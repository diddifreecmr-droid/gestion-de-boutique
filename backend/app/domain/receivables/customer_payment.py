"""Versement client réparti sur ses crédits (textile v2, T11/T12 ; parcours Créances).

- `plan_allocations` : le montant est imputé aux créances **En cours** du client, de la plus
  ancienne (date d'ouverture, puis enregistrement) à la plus récente ; une créance est soldée
  avant de passer à la suivante (débordement exact). Montant ≤ 0 → `InvalidAmount` (400) ;
  montant > total des restes → `ReceivableOverpayment` (`OVERPAYMENT`, 422), rien n'est
  imputé. Les créances En perte, Soldées ou Annulées ne reçoivent rien ici.
- `CustomerPayment` : le regroupement (montant total, mode, date, note « Commande », qui a
  encaissé) ; chaque part est un `Installment` ordinaire de la créance touchée, enregistré par
  la règle existante `record_installment` (aucune règle dupliquée).
"""

from collections.abc import Sequence
from dataclasses import dataclass, field
from datetime import date, datetime

from app.domain.receivables.errors import ReceivableOverpayment
from app.domain.receivables.ids import CustomerPaymentId
from app.domain.receivables.installment import ORDER_NOTE_MAX_LENGTH, REFERENCE_MAX_LENGTH
from app.domain.receivables.receivable import Receivable
from app.domain.receivables.values import ReceivableStatus, require_day
from app.domain.sales.ids import CustomerId
from app.domain.shared.business_day import require_aware
from app.domain.shared.errors import InvalidAmount
from app.domain.shared.events import EventCollector
from app.domain.shared.ids import ShopId, UserId
from app.domain.shared.money import Money
from app.domain.shops.ids import PaymentModeId
from app.domain.shops.values import clean_optional


@dataclass(frozen=True, slots=True)
class Allocation:
    receivable: Receivable
    amount: Money


def _oldest_first(receivable: Receivable) -> tuple[date, datetime, object]:
    return (receivable.opened_on, receivable.recorded_at, receivable.id.value)


def plan_allocations(amount: Money, receivables: Sequence[Receivable]) -> tuple[Allocation, ...]:
    """Parts d'un versement de `amount` sur les créances En cours, de la plus ancienne à la
    plus récente ; lève plutôt que d'imputer partiellement."""
    if amount.amount <= 0:
        msg = "Le montant d'un versement doit être supérieur à 0"
        raise InvalidAmount(msg, details={"field": "amount"})
    open_ones = sorted(
        (r for r in receivables if r.status is ReceivableStatus.OPEN), key=_oldest_first
    )
    outstanding = Money.total(r.remaining for r in open_ones)
    if amount > outstanding:
        raise ReceivableOverpayment(remaining=outstanding, amount=amount)
    parts: list[Allocation] = []
    left = amount
    for receivable in open_ones:
        if left.amount == 0:
            break
        part = min(left, receivable.remaining, key=lambda m: m.amount)
        parts.append(Allocation(receivable, part))
        left = left - part
    if left.amount != 0:  # exclu par le contrôle du total : défense en profondeur
        msg = "Répartition incomplète d'un versement client"
        raise AssertionError(msg)
    return tuple(parts)


@dataclass(eq=False, kw_only=True)
class CustomerPayment:
    id: CustomerPaymentId
    shop_id: ShopId
    customer_id: CustomerId
    amount: Money
    mode_id: PaymentModeId
    paid_on: date
    collected_by: UserId
    created_at: datetime
    reference: str | None = None
    order_note: str | None = None
    version: int = 0
    events: EventCollector = field(default_factory=EventCollector, repr=False)

    def __post_init__(self) -> None:
        if self.amount.amount <= 0:
            msg = "Le montant d'un versement doit être supérieur à 0"
            raise InvalidAmount(msg, details={"field": "amount"})
        require_day(self.paid_on, "CustomerPayment.paid_on")
        self.created_at = require_aware(self.created_at)
        if not isinstance(self.mode_id, PaymentModeId) or not isinstance(self.collected_by, UserId):
            msg = "CustomerPayment exige un PaymentModeId et un UserId"
            raise TypeError(msg)
        self.reference = clean_optional(
            self.reference, "reference", max_length=REFERENCE_MAX_LENGTH
        )
        self.order_note = clean_optional(
            self.order_note, "order_note", max_length=ORDER_NOTE_MAX_LENGTH
        )
