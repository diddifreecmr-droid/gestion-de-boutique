"""T11/T12 — Versement client réparti sur ses crédits (`POST /customers/{id}/payments`).

- Droit `RECEIVABLE_COLLECT` : propriétaire et **tout** vendeur (le vendeur encaisse le crédit
  de n'importe quel client, même une vente qu'il n'a pas faite : parcours Créances).
- Imputation (`plan_allocations`) : créances En cours du client, de la plus ancienne à la plus
  récente, débordement exact ; montant > total dû → `OVERPAYMENT` (422), montant ≤ 0 → 400 ;
  dans les deux cas **rien** n'est enregistré, aucun numéro consommé.
- Une part = un versement ordinaire de la créance touchée (`record_installment`, mêmes règles
  qu'UC-CRE-03 : mode actif, date RG-T09, numéro `R-…` continu), lié au regroupement
  `CustomerPayment` (montant total, mode, date, référence, note « Commande », encaisseur).
- Transaction unique, rejouée sur course (`retry.py`) ; module `receivables` éteint → 403.
"""

from dataclasses import dataclass
from datetime import date, datetime

from app.application.expenses.references import checked_capture_time
from app.application.ports.clock import Clock
from app.application.ports.uow import UnitOfWork, UnitOfWorkFactory
from app.application.receivables.collectors import CollectorNames
from app.application.receivables.ports import CustomerPaymentRepository, ReceivableRepository
from app.application.receivables.retry import with_receivable_retry
from app.application.receivables.use_cases.record_installment import active_mode
from app.application.sales.ports import CustomerRepository
from app.application.security.actor import Actor
from app.application.security.permissions import Permission
from app.application.security.policy import Policy
from app.application.security.roles import Role
from app.application.shops.context import actor_shop, performer_of
from app.application.shops.modules import require_module
from app.domain.audit.values import Performer
from app.domain.profiles.modules import Module
from app.domain.purchasing.values import Capture
from app.domain.receivables.customer_payment import Allocation, CustomerPayment, plan_allocations
from app.domain.receivables.ids import CustomerPaymentId, InstallmentId
from app.domain.receivables.installment import Installment
from app.domain.receivables.receivable import Receivable
from app.domain.sales.ids import CustomerId
from app.domain.shared.business_day import validate_entry_date
from app.domain.shared.doc_number import DocType
from app.domain.shared.money import Money
from app.domain.shops.ids import PaymentModeId


@dataclass(frozen=True, slots=True, kw_only=True)
class CustomerPaymentCommand:
    amount: int
    mode_id: PaymentModeId
    paid_on: date | None = None
    reference: str | None = None
    order_note: str | None = None
    captured_at: datetime | None = None


@dataclass(frozen=True, slots=True)
class PaymentAllocation:
    receivable: Receivable
    installment: Installment

    @property
    def remaining(self) -> Money:
        return self.receivable.remaining


@dataclass(frozen=True, slots=True)
class CustomerPaymentResult:
    payment: CustomerPayment
    allocations: tuple[PaymentAllocation, ...]
    remaining_total: Money
    """Reste dû du client (créances En cours) après ce versement."""
    collected_by: str
    """Nom de l'encaisseur (compte plateforme)."""


class RecordCustomerPayment:
    def __init__(
        self, uow_factory: UnitOfWorkFactory, policy: Policy, clock: Clock, names: CollectorNames
    ) -> None:
        self._uow_factory = uow_factory
        self._policy = policy
        self._clock = clock
        self._names = names

    def execute(
        self, actor: Actor, customer_id: CustomerId, command: CustomerPaymentCommand
    ) -> CustomerPaymentResult:
        self._policy.require(actor, Permission.RECEIVABLE_COLLECT)
        payment, parts, remaining = with_receivable_retry(
            lambda: self._attempt(actor, customer_id, command)
        )
        name = self._names.names_for((actor.user_id,))[actor.user_id]
        return CustomerPaymentResult(payment, parts, remaining, name)

    def _attempt(
        self, actor: Actor, customer_id: CustomerId, command: CustomerPaymentCommand
    ) -> tuple[CustomerPayment, tuple[PaymentAllocation, ...], Money]:
        now, today = self._clock.now(), self._clock.today()
        with self._uow_factory(actor_shop(actor)) as uow:
            require_module(uow, Module.RECEIVABLES)  # avant toute lecture (§ 15.1)
            CustomerRepository.within(uow).get(customer_id)  # inconnu ici → 404 (SEC-I)
            receivables = ReceivableRepository.within(uow)
            found = receivables.for_customer(customer_id)
            amount = Money.entry(command.amount, "amount")
            plan = plan_allocations(amount, found)
            paid_on = validate_entry_date(
                command.paid_on or today, today, is_owner=actor.role is Role.OWNER
            )
            payment = CustomerPayment(
                id=CustomerPaymentId.new(),
                shop_id=uow.shop_id,
                customer_id=customer_id,
                amount=amount,
                mode_id=active_mode(uow, command.mode_id),
                paid_on=paid_on,
                collected_by=actor.user_id,
                created_at=now,
                reference=command.reference,
                order_note=command.order_note,
            )
            capture = Capture(
                created_by=actor.user_id,
                device_id=actor.device_id,
                captured_at=checked_capture_time(command.captured_at, now),
                received_at=now,
            )
            performer = performer_of(actor)
            parts = tuple(self._apply(uow, part, payment, capture, performer) for part in plan)
            for part in parts:
                receivables.update(part.receivable)
            CustomerPaymentRepository.within(uow).add(payment)
            remaining = Money.total(r.remaining for r in found if r.counts_as_due)
            uow.commit()
        return payment, parts, remaining

    @staticmethod
    def _apply(
        uow: UnitOfWork,
        part: Allocation,
        payment: CustomerPayment,
        capture: Capture,
        performer: Performer,
    ) -> PaymentAllocation:
        receivable = part.receivable
        installment = Installment(
            id=InstallmentId.new(),
            number=uow.numbering.next(DocType.RECEIPT),
            paid_on=payment.paid_on,
            amount=part.amount,
            mode_id=payment.mode_id,
            capture=capture,
            nature=receivable.nature_for_next(),
            reference=payment.reference,
            order_note=payment.order_note,
            customer_payment_id=payment.id,
        )
        receivable.record_installment(installment, performer=performer)
        return PaymentAllocation(receivable, installment)
