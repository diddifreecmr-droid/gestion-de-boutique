"""Créer un déplacement de stock (Motos v2 M4 ; docs/parcours/deplacements.md § 1).

1. Propriétaire ou comptable (`TRANSFER_WRITE`) ; de n'importe quel lieu **actif** vers un
   autre lieu actif, différent ; un ou plusieurs modèles, nombre > 0 dans l'unité de stock.
2. Le stock sort **tout de suite** du lieu de départ : un mouvement « Départ déplacement » par
   modèle, posté par le grand livre dans la même transaction. Plus que le stock du lieu →
   `STOCK_INSUFFICIENT` (422), rien n'est écrit.
3. Numéro `T-000001`, état « En route », journal « création ».

Idempotent : un `transfer_id` déjà connu renvoie le déplacement existant, sans second
mouvement. Rejoué sur conflit de concurrence (`with_stock_retry`).
"""

from collections.abc import Sequence
from dataclasses import dataclass
from decimal import Decimal

from app.application.catalog.ports import ArticleRepository
from app.application.ports.clock import Clock
from app.application.ports.uow import UnitOfWork, UnitOfWorkFactory
from app.application.security.actor import Actor
from app.application.security.permissions import Permission
from app.application.security.policy import Policy
from app.application.shops.context import actor_shop, performer_of
from app.application.shops.ports import LocationRepository
from app.application.stock.ledger import StockLedger
from app.application.stock.ports import TransferRepository
from app.application.stock.postings import Posting
from app.application.stock.retry import with_stock_retry
from app.application.stock.use_cases.transfer_views import TransferNames, TransferView, view_of
from app.domain.catalog.ids import ArticleId
from app.domain.shared.doc_number import DocType
from app.domain.shared.errors import ValidationFailed
from app.domain.shared.quantity import Quantity
from app.domain.shops.ids import LocationId
from app.domain.stock.ids import TransferId
from app.domain.stock.transfer import Transfer
from app.domain.stock.values import MovementType, SourceRef, SourceType


@dataclass(frozen=True, slots=True, kw_only=True)
class TransferCommand:
    from_location_id: LocationId
    to_location_id: LocationId
    lines: Sequence[tuple[ArticleId, Decimal | str]]
    note: str | None = None
    transfer_id: TransferId | None = None


def transfer_source(transfer: Transfer) -> SourceRef:
    return SourceRef(SourceType.TRANSFER, transfer.id.value, str(transfer.number))


class CreateTransfer:
    def __init__(
        self, uow_factory: UnitOfWorkFactory, policy: Policy, ledger: StockLedger, clock: Clock
    ) -> None:
        self._uow_factory = uow_factory
        self._policy = policy
        self._ledger = ledger
        self._clock = clock

    def execute(self, actor: Actor, command: TransferCommand) -> tuple[TransferView, bool]:
        """(vue, vrai si créé) ; faux au rejeu d'un identifiant connu."""
        self._policy.require(actor, Permission.TRANSFER_WRITE)
        return with_stock_retry(lambda: self._attempt(actor, command))

    def _attempt(self, actor: Actor, command: TransferCommand) -> tuple[TransferView, bool]:
        now = self._clock.now()
        with self._uow_factory(actor_shop(actor)) as uow:
            transfers = TransferRepository.within(uow)
            if command.transfer_id is not None:
                existing = transfers.find(command.transfer_id)
                if existing is not None:
                    return view_of(actor, existing, TransferNames.read(uow), now), False
            for field, location_id in (
                ("from_location_id", command.from_location_id),
                ("to_location_id", command.to_location_id),
            ):
                _require_active(uow, location_id, field)
            transfer = Transfer.create(
                shop_id=uow.shop_id,
                number=uow.numbering.next(DocType.TRANSFER),
                from_location_id=command.from_location_id,
                to_location_id=command.to_location_id,
                quantities=_quantities(uow, command.lines),
                note=command.note,
                performer=performer_of(actor),
                now=now,
                transfer_id=command.transfer_id,
            )
            transfers.add(transfer)
            for line in transfer.lines:
                posting = Posting(
                    article_id=line.article_id,
                    location_id=transfer.from_location_id,
                    type=MovementType.TRANSFER_OUT,
                    quantity=line.sent,
                    source=transfer_source(transfer),
                    occurred_at=now,
                    author_id=actor.user_id,
                )
                self._ledger.record_exit(uow, posting)
            view = view_of(actor, transfer, TransferNames.read(uow), now)
            uow.commit()
        return view, True


def _require_active(uow: UnitOfWork, location_id: LocationId, field: str) -> None:
    location = LocationRepository.within(uow).get(location_id)
    if not location.active:
        msg = "Ce lieu est désactivé"
        raise ValidationFailed(msg, details={"field": field})


def _quantities(
    uow: UnitOfWork, lines: Sequence[tuple[ArticleId, Decimal | str]]
) -> list[tuple[ArticleId, Quantity]]:
    articles = ArticleRepository.within(uow)
    found = []
    for article_id, value in lines:
        article = articles.get(article_id)
        found.append((article.id, Quantity.of(value, article.details.fields.stock_unit)))
    return found
