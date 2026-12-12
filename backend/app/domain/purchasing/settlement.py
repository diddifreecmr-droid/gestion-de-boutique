"""Règlement fournisseur réparti sur ses achats (Textile v2, T18 ; parcours « Plus »).

- `plan_settlement` : le montant est imputé aux achats **valides** non soldés du fournisseur,
  du plus ancien au plus récent (date d'achat, puis instant d'enregistrement) ; un achat est
  soldé avant de passer au suivant (débordement exact). Montant ≤ 0 → `InvalidAmount` (400) ;
  montant > total des restes → `Overpayment` (`OVERPAYMENT`, 422), rien n'est imputé. Les
  achats annulés ne reçoivent rien.
- `SupplierSettlement` : le regroupement (montant total, mode, date, référence, note, qui a
  payé) ; chaque part est un `SupplierPayment` ordinaire de l'achat touché, noté par la règle
  existante `add_payment` (aucune règle dupliquée).
"""

from collections.abc import Sequence
from dataclasses import dataclass, field
from datetime import date, datetime

from app.domain.purchasing.errors import Overpayment
from app.domain.purchasing.ids import SupplierId, SupplierSettlementId
from app.domain.purchasing.payments import REFERENCE_MAX_LENGTH
from app.domain.purchasing.purchase import Purchase
from app.domain.purchasing.rules import PurchaseStatus
from app.domain.shared.business_day import require_aware
from app.domain.shared.errors import InvalidAmount
from app.domain.shared.events import EventCollector
from app.domain.shared.ids import ShopId, UserId
from app.domain.shared.money import Money
from app.domain.shops.ids import PaymentModeId
from app.domain.shops.values import clean_optional

NOTE_MAX_LENGTH = 500


@dataclass(frozen=True, slots=True)
class SettlementPart:
    purchase: Purchase
    amount: Money


def oldest_first(purchase: Purchase) -> tuple[date, datetime, object]:
    return (purchase.details.purchase_date, purchase.capture.received_at, purchase.id.value)


def outstanding(purchases: Sequence[Purchase]) -> list[Purchase]:
    """Achats valides avec un reste à payer, du plus ancien au plus récent."""
    open_ones = [p for p in purchases if p.status is PurchaseStatus.VALID and p.balance.amount > 0]
    return sorted(open_ones, key=oldest_first)


def supplier_balance(purchases: Sequence[Purchase]) -> Money:
    """Reste dû au fournisseur : somme des restes de ses achats valides (annulés exclus)."""
    return Money.total(p.balance for p in purchases if p.status is PurchaseStatus.VALID)


def plan_settlement(amount: Money, purchases: Sequence[Purchase]) -> tuple[SettlementPart, ...]:
    """Parts d'un règlement de `amount` sur les achats non soldés, du plus ancien au plus
    récent ; lève plutôt que d'imputer partiellement."""
    if amount.amount <= 0:
        msg = "Le montant d'un règlement doit être supérieur à 0"
        raise InvalidAmount(msg, details={"field": "amount"})
    valid = [p for p in purchases if p.status is PurchaseStatus.VALID]
    if amount > supplier_balance(valid):
        raise Overpayment(
            total=Money.total(p.total for p in valid), paid=Money.total(p.paid for p in valid)
        )
    parts: list[SettlementPart] = []
    left = amount
    for purchase in outstanding(valid):
        if left.amount == 0:
            break
        part = min(left, purchase.balance)
        parts.append(SettlementPart(purchase, part))
        left = left - part
    if left.amount != 0:  # exclu par le contrôle du total : défense en profondeur
        msg = "Répartition incomplète d'un règlement fournisseur"
        raise AssertionError(msg)
    return tuple(parts)


@dataclass(eq=False, kw_only=True)
class SupplierSettlement:
    id: SupplierSettlementId
    shop_id: ShopId
    supplier_id: SupplierId
    amount: Money
    mode_id: PaymentModeId
    paid_on: date
    paid_by: UserId
    created_at: datetime
    reference: str | None = None
    note: str | None = None
    version: int = 0
    events: EventCollector = field(default_factory=EventCollector, repr=False)

    def __post_init__(self) -> None:
        if self.amount.amount <= 0:
            msg = "Le montant d'un règlement doit être supérieur à 0"
            raise InvalidAmount(msg, details={"field": "amount"})
        if isinstance(self.paid_on, datetime) or not isinstance(self.paid_on, date):
            msg = "SupplierSettlement.paid_on doit être une date"
            raise TypeError(msg)
        self.created_at = require_aware(self.created_at)
        typed = (
            isinstance(self.supplier_id, SupplierId)
            and isinstance(self.mode_id, PaymentModeId)
            and isinstance(self.paid_by, UserId)
        )
        if not typed:
            msg = "SupplierSettlement exige un SupplierId, un PaymentModeId et un UserId"
            raise TypeError(msg)
        self.reference = clean_optional(
            self.reference, "reference", max_length=REFERENCE_MAX_LENGTH
        )
        self.note = clean_optional(self.note, "note", max_length=NOTE_MAX_LENGTH)
