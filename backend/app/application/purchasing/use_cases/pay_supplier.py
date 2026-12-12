"""T18 — Payer un fournisseur (propriétaire ; parcours « Plus », spec textile v2 § 6).

Le montant est réparti sur les achats **valides non soldés** du fournisseur, du plus ancien au
plus récent (`plan_settlement`) ; chaque part est notée sur son achat par la règle de
`POST /purchases/{id}/payments` (`supplier_payment` + `add_payment`), avec la même date, le
même mode et la même référence, liée au règlement (`settlement_id`). Montant > reste dû →
`OVERPAYMENT` (422), rien n'est enregistré ; ≤ 0 → 400 ; mode inconnu → 404, inactif → 400.
Tout est écrit dans une seule transaction : le regroupement et chaque achat touché.
"""

from dataclasses import dataclass
from datetime import date

from app.application.ports.clock import Clock
from app.application.ports.uow import UnitOfWorkFactory
from app.application.purchasing.ports import (
    PurchaseRepository,
    SupplierRepository,
    SupplierSettlementRepository,
)
from app.application.purchasing.supplier_payments import supplier_payment
from app.application.security.actor import Actor
from app.application.security.permissions import Permission
from app.application.security.policy import Policy
from app.application.security.roles import Role
from app.application.shops.context import actor_shop, performer_of
from app.domain.purchasing.ids import SupplierId, SupplierPaymentId, SupplierSettlementId
from app.domain.purchasing.payment_rules import add_payment
from app.domain.purchasing.purchase import Purchase
from app.domain.purchasing.settlement import (
    SupplierSettlement,
    plan_settlement,
    supplier_balance,
)
from app.domain.shared.business_day import validate_entry_date
from app.domain.shared.money import Money
from app.domain.shops.ids import PaymentModeId


@dataclass(frozen=True, slots=True, kw_only=True)
class SupplierPaymentCommand:
    supplier_id: SupplierId
    amount: int
    mode_id: PaymentModeId
    paid_on: date | None = None
    reference: str | None = None
    note: str | None = None


@dataclass(frozen=True, slots=True)
class Allocation:
    purchase: Purchase
    amount: Money
    """Part imputée à cet achat ; `purchase.balance` est le reste **après** cette part."""


@dataclass(frozen=True, slots=True)
class SupplierPaymentResult:
    settlement: SupplierSettlement
    allocations: list[Allocation]
    remaining_balance: Money
    """Reste dû au fournisseur après ce règlement."""


class PaySupplier:
    def __init__(self, uow_factory: UnitOfWorkFactory, policy: Policy, clock: Clock) -> None:
        self._uow_factory = uow_factory
        self._policy = policy
        self._clock = clock

    def execute(self, actor: Actor, command: SupplierPaymentCommand) -> SupplierPaymentResult:
        self._policy.require(actor, Permission.SUPPLIER_PAY)
        now, today = self._clock.now(), self._clock.today()
        paid_on = command.paid_on or today
        validate_entry_date(paid_on, today, is_owner=actor.role is Role.OWNER)
        with self._uow_factory(actor_shop(actor)) as uow:
            supplier = SupplierRepository.within(uow).get(command.supplier_id)
            purchases = PurchaseRepository.within(uow)
            owed = purchases.for_supplier(supplier.id)
            parts = plan_settlement(Money.entry(command.amount, "amount"), owed)
            settlement = SupplierSettlement(
                id=SupplierSettlementId.new(),
                shop_id=uow.shop_id,
                supplier_id=supplier.id,
                amount=Money(command.amount),
                mode_id=command.mode_id,
                paid_on=paid_on,
                paid_by=actor.user_id,
                created_at=now,
                reference=command.reference,
                note=command.note,
            )
            allocations: list[Allocation] = []
            for part in parts:
                payment = supplier_payment(
                    uow,
                    payment_id=SupplierPaymentId.new(),
                    amount=part.amount.amount,
                    mode_id=command.mode_id,
                    paid_on=paid_on,
                    reference=command.reference,
                    now=now,
                    actor=actor,
                    settlement_id=settlement.id,
                )
                add_payment(part.purchase, payment, performer=performer_of(actor))
                purchases.update(part.purchase)
                allocations.append(Allocation(part.purchase, part.amount))
            SupplierSettlementRepository.within(uow).add(settlement)
            uow.commit()
        return SupplierPaymentResult(settlement, allocations, supplier_balance(owed))
