"""T18 — Règlement fournisseur réparti : du plus ancien arrivage non soldé au plus récent,
débordement exact d'un arrivage au suivant, annulés ignorés, dépassement refusé en bloc
(`OVERPAYMENT`, convention du module), montant ≤ 0 refusé (400)."""

from datetime import date, timedelta

import pytest

from app.domain.purchasing.errors import Overpayment
from app.domain.purchasing.ids import SupplierId, SupplierSettlementId
from app.domain.purchasing.payment_rules import add_payment
from app.domain.purchasing.payments import SupplierPayment
from app.domain.purchasing.purchase import Purchase
from app.domain.purchasing.settlement import SupplierSettlement, plan_settlement
from app.domain.shared.errors import InvalidAmount
from app.domain.shared.ids import ShopId
from app.domain.shared.money import Money
from app.domain.shops.ids import PaymentModeId
from tests.contracts.catalog_data import NOW
from tests.contracts.purchasing_data import WHO, payment, purchase

SHOP = ShopId.new()
DAY = date(2026, 11, 10)
TOTAL = 1_315_000  # total d'un achat de `purchasing_data.purchase`


def _purchases() -> tuple[Purchase, Purchase, Purchase]:
    """Trois arrivages : le plus ancien (position 2, daté J-1), un intermédiaire déjà en partie
    payé, un récent ; l'ordre d'enregistrement ne reflète pas l'ordre des dates."""
    recent = purchase(SHOP, 3, on=DAY + timedelta(days=1))
    oldest = purchase(SHOP, 2, on=DAY - timedelta(days=1))
    middle = purchase(SHOP, 1, on=DAY)
    add_payment(middle, payment(1_000_000), performer=WHO)
    return recent, oldest, middle


def test_amount_spills_over_from_oldest_to_newest() -> None:
    recent, oldest, middle = _purchases()
    parts = plan_settlement(Money(TOTAL + 400_000), (recent, oldest, middle))
    assert [(p.purchase.number.sequence, p.amount.amount) for p in parts] == [
        (2, TOTAL),  # le plus ancien soldé en entier
        (1, 315_000),  # le reste dû de l'intermédiaire, soldé
        (3, 85_000),  # le débordement exact sur le plus récent
    ]


def test_exact_balance_of_the_oldest_touches_only_it() -> None:
    recent, oldest, middle = _purchases()
    parts = plan_settlement(Money(TOTAL), (recent, oldest, middle))
    assert [(p.purchase.id, p.amount) for p in parts] == [(oldest.id, Money(TOTAL))]


def test_cancelled_and_settled_purchases_receive_nothing() -> None:
    recent, oldest, middle = _purchases()
    oldest.cancel("doublon", performer=WHO, now=NOW)
    add_payment(middle, payment(315_000), performer=WHO)
    parts = plan_settlement(Money(1), (recent, oldest, middle))
    assert [(p.purchase.id, p.amount.amount) for p in parts] == [(recent.id, 1)]


def test_overpayment_is_refused_as_a_whole() -> None:
    recent, oldest, middle = _purchases()
    outstanding = 2 * TOTAL + 315_000
    with pytest.raises(Overpayment) as refused:
        plan_settlement(Money(outstanding + 1), (recent, oldest, middle))
    assert refused.value.details["remaining"] == outstanding
    assert plan_settlement(Money(outstanding), (recent, oldest, middle))  # la limite passe


@pytest.mark.parametrize("amount", [0, -1])
def test_non_positive_amount_is_a_validation_error(amount: int) -> None:
    with pytest.raises(InvalidAmount) as refused:
        plan_settlement(Money(amount), (purchase(SHOP, 1),))
    assert refused.value.details["field"] == "amount"


def test_settlement_grouping_cleans_its_fields_and_links_payments() -> None:
    settlement = SupplierSettlement(
        id=SupplierSettlementId.new(),
        shop_id=SHOP,
        supplier_id=SupplierId.new(),
        amount=Money(5_000),
        mode_id=PaymentModeId.new(),
        paid_on=DAY,
        paid_by=WHO.user_id,
        created_at=NOW,
        reference="  reçu 7 ",
        note=" ",
    )
    assert (settlement.reference, settlement.note, settlement.version) == ("reçu 7", None, 0)
    linked = SupplierPayment(
        id=payment(1).id,
        paid_on=DAY,
        amount=Money(1),
        mode_id=settlement.mode_id,
        recorded_at=NOW,
        recorded_by=WHO.user_id,
        settlement_id=settlement.id,
    )
    assert (linked.settlement_id, payment(1).settlement_id) == (settlement.id, None)
    with pytest.raises(InvalidAmount):
        SupplierSettlement(
            id=SupplierSettlementId.new(), shop_id=SHOP, supplier_id=SupplierId.new(),
            amount=Money(0), mode_id=settlement.mode_id, paid_on=DAY, paid_by=WHO.user_id,
            created_at=NOW,
        )  # fmt: skip
