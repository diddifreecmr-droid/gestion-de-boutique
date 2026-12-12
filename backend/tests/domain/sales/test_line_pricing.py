"""Prix d'une ligne saisi au prix unitaire ou au total (Textile v2, T3) : total gardé tel quel
(10 000 F pour 3 m, jamais 9 999), prix unitaire dérivé demi vers le haut, concordance exigée
quand les deux sont donnés, refus quand aucun n'est donné ; `SaleLine` suit le total saisi."""

from decimal import Decimal

import pytest

from app.domain.catalog.ids import ArticleId
from app.domain.sales.line_pricing import LinePrice, derived_unit_price, line_price
from app.domain.sales.lines import SaleLine, SaleMode
from app.domain.shared.errors import InvalidAmount, ValidationFailed
from app.domain.shared.money import Money
from app.domain.shared.quantity import Quantity, StockUnit

THREE_METERS = Decimal("3.0")


def wax_line(price: LinePrice, cost: int | None = 2_004) -> SaleLine:
    return SaleLine(
        article_id=ArticleId.new(),
        article_name="Wax",
        sale_mode=SaleMode.METER,
        quantity=THREE_METERS,
        stock_quantity=Quantity.of("3", StockUnit.METER),
        unit_price=price.unit_price,
        entered_total=price.entered_total,
        base_price=Money(2_500),
        frozen_last_cost=None if cost is None else Money(cost),
        frozen_wac=None if cost is None else Money(cost),
    )


def test_total_alone_is_kept_exactly_and_unit_price_is_derived() -> None:
    price = line_price(THREE_METERS, unit_price=None, line_total=10_000)
    assert (price.unit_price, price.entered_total) == (Money(3_333), Money(10_000))
    assert price.total_for(THREE_METERS) == Money(10_000)  # pas 3 x 3 333 = 9 999
    assert derived_unit_price(Decimal(6), Money(10_000)) == Money(1_667)  # 1 666,67 → 1 667
    assert derived_unit_price(Decimal(2), Money(25_999)) == Money(13_000)  # 12 999,5 → 13 000


def test_unit_price_alone_keeps_the_t04_rounding() -> None:
    price = line_price(Decimal("2.5"), unit_price=1_001, line_total=None)
    assert (price.unit_price, price.entered_total) == (Money(1_001), None)
    assert price.total_for(Decimal("2.5")) == Money(2_503)  # 2 502,5 → demi vers le haut


def test_both_given_must_agree() -> None:
    agreed = line_price(THREE_METERS, unit_price=3_000, line_total=9_000)
    assert (agreed.unit_price, agreed.entered_total) == (Money(3_000), Money(9_000))
    with pytest.raises(ValidationFailed) as refused:
        line_price(THREE_METERS, unit_price=3_333, line_total=10_000)
    assert refused.value.details == {
        "field": "lines.line_total",
        "line_total": 10_000,
        "computed": 9_999,
    }


def test_neither_given_and_bad_amounts_are_refused() -> None:
    with pytest.raises(ValidationFailed) as refused:
        line_price(THREE_METERS, unit_price=None, line_total=None)
    assert refused.value.details == {"field": "lines.unit_price"}
    with pytest.raises(InvalidAmount):
        line_price(THREE_METERS, unit_price=None, line_total=-1)
    with pytest.raises(ValidationFailed):
        derived_unit_price(Decimal(0), Money(10_000))


def test_sale_line_uses_the_entered_total_for_total_and_margin() -> None:
    entered = wax_line(line_price(THREE_METERS, unit_price=None, line_total=10_000))
    assert (entered.line_total, entered.line_total_entered) == (Money(10_000), True)
    assert entered.unit_price == Money(3_333)
    assert entered.margin == Money(10_000 - 6_012)  # 3 x 2 004 = 6 012, sur le total saisi
    assert entered.margin_wac == Money(3_988)
    assert (
        wax_line(line_price(THREE_METERS, unit_price=None, line_total=10_000), None).margin is None
    )
    computed = wax_line(line_price(THREE_METERS, unit_price=3_333, line_total=None))
    assert (computed.line_total, computed.line_total_entered) == (Money(9_999), False)


def test_repricing_switches_between_entered_and_computed_totals() -> None:
    entered = wax_line(line_price(THREE_METERS, unit_price=None, line_total=10_000))
    computed = entered.repriced(Money(3_000))
    assert (computed.line_total, computed.line_total_entered) == (Money(9_000), False)
    assert computed.frozen_last_cost == entered.frozen_last_cost  # coûts figés inchangés
    again = computed.repriced(Money(2_667), entered_total=Money(8_000))
    assert (again.line_total, again.unit_price) == (Money(8_000), Money(2_667))
    with pytest.raises(InvalidAmount):
        wax_line(LinePrice(unit_price=Money(1), entered_total=Money(-5)))
