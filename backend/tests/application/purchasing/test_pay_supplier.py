"""T18 — Payer un fournisseur : réparti du plus ancien arrivage non soldé au plus récent par
la règle de UC-ACH-06, regroupé dans un règlement ; dépassement → rien d'enregistré (atomique) ;
soldes sur la liste et la fiche ; propriétaire seul (comptable et vendeur : 403)."""

from datetime import date, timedelta

import pytest

from app.application.purchasing.resolver import PurchaseInput
from app.application.purchasing.use_cases.pay_supplier import SupplierPaymentCommand
from app.application.purchasing.use_cases.record_purchase import RecordPurchaseCommand
from app.application.security.actor import Actor
from app.application.security.errors import PermissionDenied
from app.domain.catalog.article import Article
from app.domain.purchasing.errors import Overpayment
from app.domain.purchasing.ids import SupplierId
from app.domain.purchasing.supplier import SupplierDetails
from app.domain.shared.errors import InvalidAmount, NotFound
from app.domain.shops.ids import PaymentModeId
from tests.application.purchasing.support import PurchasingWorld
from tests.application.purchasing.test_payments_suppliers import cash

DAY = date(2026, 11, 10)


def arrivals(
    world: PurchasingWorld, actor: Actor, article: Article, supplier: SupplierId
) -> list[str]:
    """Trois arrivages du fournisseur : 300 000 (J-2), 500 000 (J), 200 000 (J+1), enregistrés
    dans le désordre ; renvoie leurs numéros dans l'ordre d'enregistrement."""
    numbers = []
    for on, price in (
        (DAY, 500_000),
        (DAY - timedelta(days=2), 300_000),
        (DAY + timedelta(days=1), 200_000),
    ):
        world.at(on + timedelta(days=1))
        data = PurchaseInput(
            lines=world.line(article, 1, price), purchase_date=on, supplier_id=supplier,
            location_id=world.loc(actor, "Garoua"),
        )  # fmt: skip
        view, _ = world.purchasing.record.execute(
            actor, RecordPurchaseCommand(data=data, confirm_price_gap=True)
        )
        numbers.append(str(view.purchase.number))
    return numbers


def test_payment_is_split_from_oldest_to_newest_and_grouped() -> None:
    world = PurchasingWorld()
    owner, accountant, _, hj = world.setup()
    haojue, _ = world.purchasing.suppliers.create(owner, SupplierDetails(name="Haojue"))
    on_day, oldest, newest = arrivals(world, accountant, hj, haojue.id)
    mode = cash(world, owner)
    command = SupplierPaymentCommand(
        supplier_id=haojue.id, amount=650_000, mode_id=mode, reference="virement 3", note="nov."
    )
    result = world.purchasing.pay_supplier.execute(owner, command)
    parts = [
        (str(a.purchase.number), a.amount.amount, a.purchase.balance.amount)
        for a in result.allocations
    ]
    assert parts == [
        (oldest, 300_000, 0),
        (on_day, 350_000, 150_000),
    ]  # fmt: skip
    assert result.remaining_balance.amount == 350_000
    settlement = result.settlement
    assert (settlement.amount.amount, settlement.reference, settlement.note) == (
        650_000,
        "virement 3",
        "nov.",
    )
    assert settlement.paid_on == world.clock.today()
    assert settlement.paid_by == owner.user_id
    sheet = world.purchasing.suppliers.sheet(
        owner, haojue.id, DAY - timedelta(days=5), DAY + timedelta(days=5)
    )
    statement = sheet.statement
    assert statement.balance.amount == 350_000
    assert [str(p.number) for p in statement.purchases] == [newest, on_day, oldest]
    paid = {(str(line.purchase.number), line.payment.amount.amount) for line in statement.payments}
    assert paid == {(oldest, 300_000), (on_day, 350_000)}
    assert all(line.payment.settlement_id == settlement.id for line in statement.payments)
    assert all(line.payment.reference == "virement 3" for line in statement.payments)
    assert statement.mode_names[mode]
    accounts = {
        a.supplier.name: a.balance.amount for a in world.purchasing.suppliers.list_accounts(owner)
    }
    assert accounts == {"Haojue": 350_000}


def test_overpayment_and_bad_inputs_record_nothing() -> None:
    world = PurchasingWorld()
    owner, accountant, seller, hj = world.setup()
    haojue, _ = world.purchasing.suppliers.create(owner, SupplierDetails(name="Haojue"))
    arrivals(world, accountant, hj, haojue.id)
    mode = cash(world, owner)

    def pay(actor: Actor, amount: int, mode_id: PaymentModeId = mode) -> None:
        command = SupplierPaymentCommand(supplier_id=haojue.id, amount=amount, mode_id=mode_id)
        world.purchasing.pay_supplier.execute(actor, command)

    with pytest.raises(Overpayment) as refused:
        pay(owner, 1_000_001)
    assert refused.value.details["remaining"] == 1_000_000
    for amount in (0, -5):
        with pytest.raises(InvalidAmount):
            pay(owner, amount)
    with pytest.raises(NotFound):
        pay(owner, 1, PaymentModeId.new())
    for who in (accountant, seller):
        with pytest.raises(PermissionDenied) as denied:
            pay(who, 1)
        assert denied.value.details["permission"] == "SUPPLIER_PAY"
    sheet = world.purchasing.suppliers.sheet(owner, haojue.id)
    assert (sheet.statement.balance.amount, sheet.statement.payments) == (1_000_000, [])
    pay(owner, 1_000_000)  # la limite exacte solde tout
    assert world.purchasing.suppliers.sheet(owner, haojue.id).statement.balance.amount == 0
    with pytest.raises(Overpayment):
        pay(owner, 1)


def test_cancelled_purchases_are_left_out_of_the_balance() -> None:
    world = PurchasingWorld()
    owner, accountant, _, hj = world.setup()
    haojue, _ = world.purchasing.suppliers.create(owner, SupplierDetails(name="Haojue"))
    on_day, oldest, newest = arrivals(world, accountant, hj, haojue.id)
    listing = world.purchasing.suppliers.sheet(
        owner, haojue.id, DAY - timedelta(days=5), DAY + timedelta(days=5)
    )
    cancelled = next(v.purchase for v in listing.purchases if str(v.purchase.number) == oldest)
    world.purchasing.cancel.execute(owner, cancelled.id, "doublon")
    [account] = world.purchasing.suppliers.list_accounts(owner)
    assert account.balance.amount == 700_000
    result = world.purchasing.pay_supplier.execute(
        owner,
        SupplierPaymentCommand(supplier_id=haojue.id, amount=600_000, mode_id=cash(world, owner)),
    )
    assert [(str(a.purchase.number), a.amount.amount) for a in result.allocations] == [
        (on_day, 500_000),
        (newest, 100_000),
    ]
    assert result.remaining_balance.amount == 100_000
