"""Prix du lot (T8) : total de ligne exact, prix unitaire dérivé demi vers le haut, poids du
prorata des frais inchangés, saisies refusées (aucun prix, prix incohérents)."""

from decimal import Decimal

import pytest

from app.domain.catalog.ids import ArticleId
from app.domain.purchasing.costing import consistent, unit_price_of
from app.domain.purchasing.lines import FeeKind, PurchaseFee, PurchaseLine, cost_lines
from app.domain.purchasing.units import EntryUnit
from app.domain.shared.errors import ValidationFailed
from app.domain.shared.money import Money
from app.domain.shared.quantity import Quantity, StockUnit

M = Money


def entered(quantity: str, *, unit_price: int | None = None, line_total: int | None = None,
            unit: EntryUnit = EntryUnit.UNIT) -> PurchaseLine:  # fmt: skip
    return PurchaseLine.entered(
        article_id=ArticleId.new(),
        quantity=Decimal(quantity),
        unit=unit,
        unit_price=None if unit_price is None else M(unit_price),
        line_total=None if line_total is None else M(line_total),
    )


def test_lot_price_is_the_exact_line_total_and_unit_price_is_derived_half_up() -> None:
    line = entered("3", line_total=400_000)
    assert (line.unit_price, line.total, line.line_total) == (M(133_333), M(400_000), M(400_000))
    assert entered("30", line_total=31_500, unit=EntryUnit.METER).unit_price == M(1_050)
    assert unit_price_of(M(5), Decimal(2)) == M(3)  # 2,5 → 3 (demi vers le haut)
    assert entered("2", line_total=0).unit_price == M(0)  # cadeau du fournisseur


def test_unit_price_alone_keeps_the_computed_total() -> None:
    line = entered("3", unit_price=133_333)
    assert (line.line_total, line.total) == (None, M(399_999))


def test_both_prices_must_be_consistent_in_one_direction_at_least() -> None:
    assert entered("3", unit_price=133_333, line_total=400_000).total == M(400_000)
    assert entered("0.5", unit_price=1_001, line_total=501, unit=EntryUnit.METER).total == M(501)
    assert not consistent(Decimal(3), M(100_000), M(400_000))
    with pytest.raises(ValidationFailed) as refused:
        entered("3", unit_price=100_000, line_total=400_000)
    assert refused.value.details["field"] == "lines.line_total"


def test_no_price_at_all_is_refused() -> None:
    with pytest.raises(ValidationFailed) as refused:
        entered("3")
    assert refused.value.details["field"] == "lines.unit_price"
    with pytest.raises(ValidationFailed):
        entered("3", line_total=-1)


def test_fees_are_spread_on_exact_lot_prices_and_unit_cost_includes_them() -> None:
    tergal = entered("30", line_total=31_500, unit=EntryUnit.METER)  # 1 050 F/m
    wax = entered("10", line_total=8_500, unit=EntryUnit.METER)
    fee = PurchaseFee(kind=FeeKind.OTHER, amount=M(20_000), label="Transport Douala")
    quantities = [Quantity.of(30, StockUnit.METER), Quantity.of(10, StockUnit.METER)]
    first, second = cost_lines((tergal, wax), quantities, (fee,))
    assert (first.total, second.total) == (M(31_500), M(8_500))
    assert first.fee_share + second.fee_share == M(20_000)
    assert (first.fee_share, second.fee_share) == (M(15_750), M(4_250))  # 31 500 / 40 000
    assert first.unit_cost == M(1_575)  # (31 500 + 15 750) / 30
    assert tergal.scalars("l")["l_line_total"] == 31_500
    assert wax.scalars("l")["l_unit_price"] == 850
