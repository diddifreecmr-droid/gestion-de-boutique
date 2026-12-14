"""Agrégat `Transfer` : déplacement de stock entre deux lieux (docs/parcours/deplacements.md).

Cycle de vie : En route → Reçu, En route → Reçu en partie → (réception suivante) → Reçu,
En route → Annulé (seulement tant que rien n'est reçu).

1. Création : numéro `T-000001`, de n'importe quel lieu vers un autre (différent), un ou
   plusieurs modèles comptés (aucun châssis), note facultative. Le stock sort du lieu de départ
   tout de suite (mouvements « Départ déplacement », postés par l'appelant).
2. Réception : pour chaque modèle, nombre reçu de 0 à ce qui reste en route ; au moins une moto
   reçue. Tout reçu → « Reçu » ; sinon « Reçu en partie » (le reste reste en route).
3. Annulation : seulement « En route » sans aucune réception ; le stock revient au départ.

Pas d'alerte de retard : un déplacement jamais reçu reste « En route ».
"""

from collections.abc import Iterable, Mapping, Sequence
from dataclasses import dataclass, field
from datetime import datetime
from decimal import Decimal
from enum import StrEnum

from app.domain.audit.values import EntityRef, Performer
from app.domain.catalog.ids import ArticleId
from app.domain.shared.business_day import require_aware
from app.domain.shared.doc_number import DocNumber, DocType
from app.domain.shared.errors import InvalidStateTransition, ValidationFailed
from app.domain.shared.events import EventCollector
from app.domain.shared.ids import ShopId, UserId
from app.domain.shared.quantity import Quantity
from app.domain.shops.ids import LocationId
from app.domain.shops.values import clean_optional
from app.domain.stock.ids import TransferId
from app.domain.stock.transfer_events import TransferCancelled, TransferCreated, TransferReceived
from app.domain.stock.transfer_line import TransferLine

NOTE_MAX_LENGTH = 500
MAX_LINES = 200


class TransferStatus(StrEnum):
    IN_TRANSIT = "in_transit"  # En route
    PARTIALLY_RECEIVED = "partially_received"  # Reçu en partie
    RECEIVED = "received"  # Reçu
    CANCELLED = "cancelled"  # Annulé


RECEIVABLE = frozenset({TransferStatus.IN_TRANSIT, TransferStatus.PARTIALLY_RECEIVED})


@dataclass(eq=False, kw_only=True)
class Transfer:
    id: TransferId
    shop_id: ShopId
    number: DocNumber
    from_location_id: LocationId
    to_location_id: LocationId
    lines: tuple[TransferLine, ...]
    created_at: datetime
    author_id: UserId
    note: str | None = None
    status: TransferStatus = TransferStatus.IN_TRANSIT
    received_at: datetime | None = None
    cancelled_at: datetime | None = None
    version: int = 0
    events: EventCollector = field(default_factory=EventCollector, repr=False)

    def __post_init__(self) -> None:
        self.status = TransferStatus(self.status)
        if self.number.doc_type is not DocType.TRANSFER:
            msg = f"Numéro de déplacement attendu (T-…), reçu {self.number}"
            raise ValueError(msg)
        if self.from_location_id == self.to_location_id:
            msg = "Le lieu d'arrivée doit être différent du lieu de départ"
            raise ValidationFailed(msg, details={"field": "to_location_id"})
        if not self.lines:
            msg = "Au moins un modèle à déplacer"
            raise ValidationFailed(msg, details={"field": "lines"})
        if len(self.lines) > MAX_LINES:
            msg = f"Au plus {MAX_LINES} modèles par déplacement"
            raise ValidationFailed(msg, details={"field": "lines"})
        articles = [line.article_id for line in self.lines]
        if len(set(articles)) != len(articles):
            msg = "Un modèle ne figure qu'une fois dans un déplacement"
            raise ValidationFailed(msg, details={"field": "lines"})
        self.note = clean_optional(self.note, "note", max_length=NOTE_MAX_LENGTH)
        self.created_at = require_aware(self.created_at)

    @property
    def entity(self) -> EntityRef:
        return EntityRef("transfer", self.id.value, str(self.number))

    @property
    def total_sent(self) -> Decimal:
        return _total(line.sent for line in self.lines)

    @property
    def total_received(self) -> Decimal:
        return _total(line.received for line in self.lines)

    @property
    def total_remaining(self) -> Decimal:
        return self.total_sent - self.total_received

    def line(self, article_id: ArticleId) -> TransferLine:
        for line in self.lines:
            if line.article_id == article_id:
                return line
        msg = "Modèle absent de ce déplacement"
        raise ValidationFailed(msg, details={"field": "lines", "article_id": str(article_id)})

    @classmethod
    def create(
        cls,
        *,
        shop_id: ShopId,
        number: DocNumber,
        from_location_id: LocationId,
        to_location_id: LocationId,
        quantities: Sequence[tuple[ArticleId, Quantity]],
        note: str | None,
        performer: Performer,
        now: datetime,
        transfer_id: TransferId | None = None,
    ) -> "Transfer":
        transfer = cls(
            id=transfer_id or TransferId.new(),
            shop_id=shop_id,
            number=number,
            from_location_id=from_location_id,
            to_location_id=to_location_id,
            lines=tuple(TransferLine.sending(aid, quantity) for aid, quantity in quantities),
            note=note,
            created_at=now,
            author_id=performer.user_id,
        )
        summary = f"Déplacement créé : {number} ({transfer.total_sent} en route)"
        transfer._record(TransferCreated, performer, now, summary, transfer.note)
        return transfer

    def receive(
        self, quantities: Mapping[ArticleId, Quantity], *, performer: Performer, now: datetime
    ) -> dict[ArticleId, Quantity]:
        """Enregistre une réception ; renvoie, par modèle, le nombre **entré** (> 0 seulement)."""
        if self.status not in RECEIVABLE:
            msg = "Ce déplacement n'est plus en route"
            raise InvalidStateTransition(msg, details={"status": self.status.value})
        for article_id in quantities:
            self.line(article_id)  # modèle inconnu → refus explicite
        entered = {aid: q for aid, q in quantities.items() if q.value > 0}
        if not entered:
            msg = "Au moins une moto reçue"
            raise ValidationFailed(msg, details={"field": "lines"})
        self.lines = tuple(
            line.receive(entered[line.article_id]) if line.article_id in entered else line
            for line in self.lines
        )
        complete = self.total_remaining == 0
        self.status = TransferStatus.RECEIVED if complete else TransferStatus.PARTIALLY_RECEIVED
        self.received_at = require_aware(now)
        got = _total(entered.values())
        word = "reçu" if complete else "reçu en partie"
        rest = self.total_remaining
        summary = f"Déplacement {word} : {self.number} ({got} reçu(s), {rest} reste)"
        self._record(TransferReceived, performer, now, summary, None)
        return entered

    def cancel(self, *, performer: Performer, now: datetime, reason: str | None) -> None:
        if self.status is not TransferStatus.IN_TRANSIT or self.total_received != 0:
            msg = "Seul un déplacement en route, sans rien de reçu, s'annule"
            raise InvalidStateTransition(msg, details={"status": self.status.value})
        motive = clean_optional(reason, "reason", max_length=NOTE_MAX_LENGTH)
        self.status, self.cancelled_at = TransferStatus.CANCELLED, require_aware(now)
        summary = f"Déplacement annulé : {self.number} ({self.total_sent} revenu(s) au départ)"
        self._record(TransferCancelled, performer, now, summary, motive)

    def _record(
        self,
        event: type[TransferCreated | TransferReceived | TransferCancelled],
        performer: Performer,
        now: datetime,
        summary: str,
        reason: str | None,
    ) -> None:
        self.events.record(
            event(
                shop_id=self.shop_id,
                occurred_at=now,
                performer=performer,
                entity=self.entity,
                summary=summary[:500],
                reason=reason,
            )
        )


def _total(quantities: Iterable[Quantity]) -> Decimal:
    """Somme des nombres (les lignes peuvent avoir des unités différentes hors Motos)."""
    return sum((quantity.value for quantity in quantities), Decimal(0))
