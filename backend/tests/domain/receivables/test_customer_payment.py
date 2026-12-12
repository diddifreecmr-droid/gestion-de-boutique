"""Versement client réparti (T11/T12) : plus ancien crédit d'abord, débordement exact sur les
suivants, trop-versé refusé sans rien imputer, montant nul refusé, créances fermées ignorées."""

from datetime import date

import pytest

from app.domain.receivables.customer_payment import CustomerPayment, plan_allocations
from app.domain.receivables.errors import ReceivableOverpayment
from app.domain.receivables.ids import CustomerPaymentId
from app.domain.receivables.installment import Installment
from app.domain.sales.ids import CustomerId
from app.domain.shared.errors import InvalidAmount
from app.domain.shared.ids import ShopId, UserId
from app.domain.shared.money import Money
from app.domain.shops.ids import PaymentModeId
from tests.contracts.catalog_data import NOW
from tests.contracts.receivables_data import OWNER, installment, receivable

SHOP = ShopId.new()
CUSTOMER = CustomerId.new()


def _credits() -> tuple:  # type: ignore[type-arg]
    """A (01/09, reste 300 000 - 250 000 = 50 000), B (01/10, 300 000), C (01/11, 300 000)."""
    a = receivable(SHOP, customer_id=CUSTOMER, opened_on=date(2026, 9, 1))
    a.record_installment(installment(1, 250_000), performer=OWNER)
    b = receivable(SHOP, customer_id=CUSTOMER, opened_on=date(2026, 10, 1))
    c = receivable(SHOP, customer_id=CUSTOMER, opened_on=date(2026, 11, 1))
    return a, b, c


def test_oldest_first_with_exact_spill_over() -> None:
    a, b, c = _credits()
    parts = plan_allocations(Money(120_000), [c, b, a])  # ordre d'entrée indifférent
    assert [(p.receivable.id, p.amount) for p in parts] == [
        (a.id, Money(50_000)),
        (b.id, Money(70_000)),
    ]
    whole = plan_allocations(Money(650_000), [a, b, c])  # tout le dû : trois parts exactes
    assert [p.amount for p in whole] == [Money(50_000), Money(300_000), Money(300_000)]
    assert Money.total(p.amount for p in whole) == Money(650_000)


def test_overpayment_is_refused_with_the_total_outstanding() -> None:
    a, b, c = _credits()
    with pytest.raises(ReceivableOverpayment) as refused:
        plan_allocations(Money(650_001), [a, b, c])
    assert refused.value.details == {"remaining": 650_000, "amount": 650_001}
    assert all(len(r.installments) == n for r, n in ((a, 1), (b, 0), (c, 0)))  # rien imputé


def test_zero_or_negative_amount_is_refused() -> None:
    a, _, _ = _credits()
    for amount in (0, -1):
        with pytest.raises(InvalidAmount):
            plan_allocations(Money(amount), [a])


def test_closed_receivables_receive_nothing() -> None:
    a, b, c = _credits()
    a.record_installment(installment(2, 50_000), performer=OWNER)  # A soldée
    b.mark_written_off("client parti", on=date(2026, 11, 20), performer=OWNER, now=NOW)
    parts = plan_allocations(Money(1_000), [a, b, c])
    assert [(p.receivable.id, p.amount) for p in parts] == [(c.id, Money(1_000))]
    with pytest.raises(ReceivableOverpayment):  # plus rien d'ouvert
        plan_allocations(Money(1), [a, b])


def test_customer_payment_invariants_and_installment_link() -> None:
    payment = CustomerPayment(
        id=CustomerPaymentId.new(),
        shop_id=SHOP,
        customer_id=CUSTOMER,
        amount=Money(120_000),
        mode_id=PaymentModeId.new(),
        paid_on=date(2026, 12, 12),
        collected_by=UserId.new(),
        created_at=NOW,
        reference="  ",
        order_note="  V-000124 ",
    )
    assert (payment.reference, payment.order_note, payment.version) == (None, "V-000124", 0)
    with pytest.raises(InvalidAmount):
        CustomerPayment(
            id=CustomerPaymentId.new(),
            shop_id=SHOP,
            customer_id=CUSTOMER,
            amount=Money(0),
            mode_id=PaymentModeId.new(),
            paid_on=date(2026, 12, 12),
            collected_by=UserId.new(),
            created_at=NOW,
        )
    part = Installment(
        id=installment(3).id,
        number=installment(3).number,
        paid_on=date(2026, 12, 12),
        amount=Money(50_000),
        mode_id=payment.mode_id,
        capture=installment(3).capture,
        order_note="robe de mariage",
        customer_payment_id=payment.id,
    )
    assert (part.order_note, part.customer_payment_id) == ("robe de mariage", payment.id)
    assert installment(4).customer_payment_id is None  # versement classique : aucun lien
    with pytest.raises(TypeError):
        Installment(
            id=installment(5).id,
            number=installment(5).number,
            paid_on=date(2026, 12, 12),
            amount=Money(1),
            mode_id=payment.mode_id,
            capture=installment(5).capture,
            customer_payment_id=installment(5).id,  # type: ignore[arg-type]
        )
