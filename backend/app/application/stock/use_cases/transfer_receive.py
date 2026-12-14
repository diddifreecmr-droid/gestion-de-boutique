"""Recevoir ou annuler un déplacement de stock (Motos v2 M4 ; deplacements.md § 3 et § 4).

- Réception (`TRANSFER_WRITE`, propriétaire ou comptable) : par modèle, nombre reçu de 0 à ce
  qui reste en route (pré-rempli à l'envoyé par l'écran) ; au moins une moto. Le reçu entre au
  lieu d'arrivée (« Arrivée déplacement ») ; tout reçu → « Reçu », sinon « Reçu en partie »
  (le reste reste en route, une réception suivante est possible). `version` lue (409 sinon).
- Annulation (`TRANSFER_CANCEL`) : seulement « En route » sans rien de reçu ; chaque départ est
  annulé (mouvement « Annulation » : les motos reviennent au lieu de départ). Comptable : son
  déplacement, le jour même. Journal « sensible ».

Rejoué sur conflit de concurrence (`with_stock_retry`).
"""

from collections.abc import Mapping
from decimal import Decimal

from app.application.ports.clock import Clock
from app.application.ports.uow import UnitOfWorkFactory
from app.application.security.actor import Actor
from app.application.security.permissions import Permission
from app.application.security.policy import Policy
from app.application.shops.context import actor_shop, performer_of, require_version
from app.application.stock.ledger import StockLedger
from app.application.stock.ports import StockMovementLog, TransferRepository
from app.application.stock.postings import Posting
from app.application.stock.retry import with_stock_retry
from app.application.stock.use_cases.transfer_create import transfer_source
from app.application.stock.use_cases.transfer_views import (
    TransferNames,
    TransferView,
    require_cancel,
    view_of,
)
from app.domain.catalog.ids import ArticleId
from app.domain.shared.quantity import Quantity
from app.domain.stock.ids import TransferId
from app.domain.stock.values import MovementType

type Received = Mapping[ArticleId, Decimal | str]


class ReceiveTransfer:
    def __init__(
        self, uow_factory: UnitOfWorkFactory, policy: Policy, ledger: StockLedger, clock: Clock
    ) -> None:
        self._uow_factory = uow_factory
        self._policy = policy
        self._ledger = ledger
        self._clock = clock

    def execute(
        self, actor: Actor, transfer_id: TransferId, received: Received, version: int
    ) -> TransferView:
        self._policy.require(actor, Permission.TRANSFER_WRITE)
        return with_stock_retry(lambda: self._attempt(actor, transfer_id, received, version))

    def _attempt(
        self, actor: Actor, transfer_id: TransferId, received: Received, version: int
    ) -> TransferView:
        now = self._clock.now()
        with self._uow_factory(actor_shop(actor)) as uow:
            transfers = TransferRepository.within(uow)
            transfer = transfers.get(transfer_id)
            require_version(transfer.version, version)
            quantities = {
                aid: Quantity.of(value, transfer.line(aid).unit) for aid, value in received.items()
            }
            entered = transfer.receive(quantities, performer=performer_of(actor), now=now)
            transfers.update(transfer)
            for article_id, quantity in entered.items():
                posting = Posting(
                    article_id=article_id,
                    location_id=transfer.to_location_id,
                    type=MovementType.TRANSFER_IN,
                    quantity=quantity,
                    source=transfer_source(transfer),
                    occurred_at=now,
                    author_id=actor.user_id,
                )
                self._ledger.record_entry(uow, posting)
            view = view_of(actor, transfer, TransferNames.read(uow), now)
            uow.commit()
        return view


class CancelTransfer:
    def __init__(
        self, uow_factory: UnitOfWorkFactory, policy: Policy, ledger: StockLedger, clock: Clock
    ) -> None:
        self._uow_factory = uow_factory
        self._policy = policy
        self._ledger = ledger
        self._clock = clock

    def execute(
        self, actor: Actor, transfer_id: TransferId, version: int, reason: str | None = None
    ) -> TransferView:
        self._policy.require(actor, Permission.TRANSFER_CANCEL)
        return with_stock_retry(lambda: self._attempt(actor, transfer_id, version, reason))

    def _attempt(
        self, actor: Actor, transfer_id: TransferId, version: int, reason: str | None
    ) -> TransferView:
        now = self._clock.now()
        with self._uow_factory(actor_shop(actor)) as uow:
            transfers = TransferRepository.within(uow)
            transfer = transfers.get(transfer_id)
            require_version(transfer.version, version)
            require_cancel(self._policy, actor, transfer, now)
            transfer.cancel(performer=performer_of(actor), now=now, reason=reason)
            transfers.update(transfer)
            departures = [
                m
                for m in StockMovementLog.within(uow).for_source(transfer.id.value)
                if m.type is MovementType.TRANSFER_OUT
            ]
            if len(departures) != len(transfer.lines):
                msg = f"Déplacement {transfer.number} : départs du grand livre incomplets"
                raise RuntimeError(msg)
            for movement in departures:
                self._ledger.reverse(
                    uow,
                    movement.id,
                    source=transfer_source(transfer),
                    author_id=actor.user_id,
                    occurred_at=now,
                )
            view = view_of(actor, transfer, TransferNames.read(uow), now)
            uow.commit()
        return view
