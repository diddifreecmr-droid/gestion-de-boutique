"""Ligne d'un déplacement de stock : un modèle, le nombre envoyé et le nombre déjà reçu.

Compté par modèle seulement (aucun numéro de châssis). `received` est **cumulé** sur les
réceptions successives ; `remaining` (envoyé - reçu) est ce qui reste « En route ».
"""

from dataclasses import dataclass

from app.domain.catalog.ids import ArticleId
from app.domain.shared.errors import ValidationFailed
from app.domain.shared.quantity import Quantity, StockUnit


@dataclass(frozen=True, slots=True, kw_only=True)
class TransferLine:
    article_id: ArticleId
    unit: StockUnit
    sent: Quantity
    received: Quantity

    def __post_init__(self) -> None:
        object.__setattr__(self, "unit", StockUnit(self.unit))
        if self.sent.unit is not self.unit or self.received.unit is not self.unit:
            msg = "Quantités d'un déplacement dans une autre unité que celle de la ligne"
            raise ValueError(msg)
        self.sent.require_positive("quantity")
        if self.received.value < 0 or self.remaining.value < 0:
            msg = "Nombre reçu hors de 0 à l'envoyé"
            raise ValidationFailed(msg, details={"field": "received"})

    @classmethod
    def sending(cls, article_id: ArticleId, quantity: Quantity) -> "TransferLine":
        unit = quantity.unit
        return cls(article_id=article_id, unit=unit, sent=quantity, received=Quantity.zero(unit))

    @property
    def remaining(self) -> Quantity:
        return self.sent - self.received

    def receive(self, quantity: Quantity) -> "TransferLine":
        """Ligne après une réception de `quantity` (0 accepté : rien reçu pour ce modèle)."""
        if quantity.unit is not self.unit:
            msg = "Quantité reçue dans une autre unité que celle de la ligne"
            raise ValueError(msg)
        if quantity.value < 0 or (self.remaining - quantity).value < 0:
            msg = "On ne reçoit pas plus que ce qui reste en route"
            raise ValidationFailed(
                msg,
                details={
                    "field": "lines",
                    "article_id": str(self.article_id),
                    "remaining": str(self.remaining),
                },
            )
        return TransferLine(
            article_id=self.article_id,
            unit=self.unit,
            sent=self.sent,
            received=self.received + quantity,
        )
