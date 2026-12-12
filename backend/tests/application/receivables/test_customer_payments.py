"""T11/T12 — Versement client réparti : plus ancien crédit d'abord puis débordement, parts liées
au regroupement, trop-versé sans trace ni numéro consommé, tout vendeur encaisse, droits,
encaisseur et note « Commande » visibles du gérant (fiche et relevé)."""

from datetime import date

import pytest

from app.application.receivables.use_cases.customer_payment import CustomerPaymentCommand
from app.application.security.errors import PermissionDenied
from app.domain.receivables.errors import ReceivableOverpayment
from app.domain.receivables.ids import receivable_id_for_sale
from app.domain.receivables.values import ReceivableStatus
from app.domain.sales.ids import CustomerId
from app.domain.shared.errors import InvalidAmount, NotFound
from app.domain.shared.money import Money
from app.domain.shared.roles import Role
from tests.application.receivables.support import ReceivablesWorld


def _command(world: ReceivablesWorld, actor, amount: int, **extra):  # type: ignore[no-untyped-def]
    return CustomerPaymentCommand(amount=amount, mode_id=world.mode(actor), **extra)


def test_split_oldest_first_then_spill_over_with_shared_grouping() -> None:
    world = ReceivablesWorld()
    owner, _, seller, hj, view = world.scn01()  # créance A : 480 000 (01/11)
    world.at(date(2026, 11, 12))
    newer = world.credit(seller, hj, 780_000, 300_000).sale  # créance B : 480 000 (12/11)
    customer = view.receivable.customer_id
    other = world.member(owner, "677000009", Role.SELLER, "Garoua")  # n'a vendu ni A ni B
    result = world.receivables.record_customer_payment.execute(
        other, customer, _command(world, other, 500_000, order_note=" V-000001 ")
    )
    parts = [
        (p.receivable.sale_number, p.installment.amount, p.remaining) for p in result.allocations
    ]
    assert parts == [
        ("V-000001", Money(480_000), Money.zero()),
        ("V-000002", Money(20_000), Money(460_000)),
    ]
    assert [str(p.installment.number) for p in result.allocations] == ["R-000001", "R-000002"]
    assert result.remaining_total == Money(460_000)
    assert result.collected_by == "Paul"  # nom du compte du vendeur encaisseur
    assert (result.payment.amount, result.payment.order_note) == (Money(500_000), "V-000001")
    assert result.payment.collected_by == other.user_id
    assert all(p.installment.customer_payment_id == result.payment.id for p in result.allocations)
    assert all(p.installment.order_note == "V-000001" for p in result.allocations)
    oldest = world.get(owner, view.receivable.id)
    assert oldest.receivable.status is ReceivableStatus.SETTLED
    assert oldest.collectors[other.user_id] == "Paul"  # fiche gérant : « qui a encaissé »
    statement = world.receivables.statement.execute(owner, customer)
    paid = [line for line in statement.lines if line.kind == "installment"]
    assert [line.installment.order_note for line in paid if line.installment] == ["V-000001"] * 2
    assert statement.collectors[other.user_id] == "Paul"
    assert statement.total_due == Money(460_000)
    newer_view = world.get(owner, receivable_id_for_sale(newer.id))
    assert newer_view.receivable.remaining == Money(460_000)


def test_overpayment_and_zero_leave_no_trace_and_consume_no_number() -> None:
    world = ReceivablesWorld()
    owner, _, seller, _, view = world.scn01()
    customer = view.receivable.customer_id
    with pytest.raises(ReceivableOverpayment) as refused:
        world.receivables.record_customer_payment.execute(
            seller, customer, _command(world, seller, 480_001)
        )
    assert refused.value.details == {"remaining": 480_000, "amount": 480_001}
    with pytest.raises(InvalidAmount):
        world.receivables.record_customer_payment.execute(
            seller, customer, _command(world, seller, 0)
        )
    assert world.get(owner, view.receivable.id).receivable.installments == ()
    paid = world.receivables.record_customer_payment.execute(
        seller, customer, _command(world, seller, 480_000)
    )
    assert str(paid.allocations[0].installment.number) == "R-000001"  # aucun numéro consommé
    assert paid.remaining_total == Money.zero()
    with pytest.raises(ReceivableOverpayment):  # plus rien d'ouvert
        world.receivables.record_customer_payment.execute(
            seller, customer, _command(world, seller, 1)
        )


def test_rights_and_unknown_customer() -> None:
    world = ReceivablesWorld()
    owner, accountant, seller, _, view = world.scn01()
    customer = view.receivable.customer_id
    for who in (accountant, world.member(owner, "677000010", Role.DRIVER)):
        with pytest.raises(PermissionDenied):
            world.receivables.record_customer_payment.execute(
                who, customer, _command(world, seller, 1_000)
            )
    with pytest.raises(NotFound):
        world.receivables.record_customer_payment.execute(
            seller, CustomerId.new(), _command(world, seller, 1_000)
        )
    assert world.get(owner, view.receivable.id).receivable.installments == ()
    done = world.receivables.record_customer_payment.execute(
        owner, customer, _command(world, owner, 1_000, paid_on=date(2026, 11, 1))
    )
    assert done.allocations[0].installment.paid_on == date(2026, 11, 1)  # propriétaire : date libre
