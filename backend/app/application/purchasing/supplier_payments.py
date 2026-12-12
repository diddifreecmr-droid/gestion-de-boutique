"""Paiement fournisseur construit depuis une saisie (UC-ACH-06 ; acompte à la création, T8).

Une seule règle d'application pour `POST /purchases/{id}/payments`, pour `payments[]` de
`POST /purchases` et pour chaque part d'un règlement `POST /suppliers/{id}/payments` (T18) :
mode de paiement **actif** de la boutique (autre boutique → 404), montant > 0, référence
facultative ; puis la règle du domaine `add_payment` (total payé ≤ total, achat valide).
L'acompte est daté du jour d'achat, déjà contrôlé par le résolveur (RG-T09) ; une part de
règlement porte le `settlement_id` qui la regroupe.
"""

from collections.abc import Sequence
from datetime import date, datetime

from app.application.ports.uow import UnitOfWork
from app.application.purchasing.resolver import PaymentInput, inactive
from app.application.security.actor import Actor
from app.application.shops.context import performer_of
from app.application.shops.ports import PaymentModeRepository
from app.domain.purchasing.ids import SupplierPaymentId, SupplierSettlementId
from app.domain.purchasing.payment_rules import add_payment
from app.domain.purchasing.payments import SupplierPayment
from app.domain.purchasing.purchase import Purchase
from app.domain.shared.money import Money
from app.domain.shops.ids import PaymentModeId


def supplier_payment(
    uow: UnitOfWork,
    *,
    payment_id: SupplierPaymentId,
    amount: int,
    mode_id: PaymentModeId,
    paid_on: date,
    reference: str | None,
    now: datetime,
    actor: Actor,
    settlement_id: SupplierSettlementId | None = None,
) -> SupplierPayment:
    mode = PaymentModeRepository.within(uow).get(mode_id)
    if not mode.details.active:
        raise inactive("mode_id")
    return SupplierPayment(
        id=payment_id,
        paid_on=paid_on,
        amount=Money.entry(amount, "amount"),
        mode_id=mode.id,
        recorded_at=now,
        recorded_by=actor.user_id,
        reference=reference,
        settlement_id=settlement_id,
    )


def record_deposit(
    uow: UnitOfWork,
    purchase: Purchase,
    deposits: Sequence[PaymentInput],
    *,
    now: datetime,
    actor: Actor,
) -> None:
    """Note les acomptes sur l'achat qui vient d'être chiffré (T8) ; `Overpayment` annule tout."""
    for deposit in deposits:
        payment = supplier_payment(
            uow,
            payment_id=SupplierPaymentId.new(),
            amount=deposit.amount,
            mode_id=deposit.mode_id,
            paid_on=purchase.details.purchase_date,
            reference=deposit.reference,
            now=now,
            actor=actor,
        )
        add_payment(purchase, payment, performer=performer_of(actor))
