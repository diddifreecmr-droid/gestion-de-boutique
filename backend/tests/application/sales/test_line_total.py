"""Total de ligne saisi tel quel (Textile v2, T3) au niveau des cas d'utilisation : vente à
crédit de 3 m pour 10 000 F → total, créance et marge sur 10 000 (pas 9 999), prix unitaire
dérivé 3 333 ; refus sans prix ni total, ou discordants ; modification par le total (UC-VEN-07) ;
total prévu d'un échange."""

from dataclasses import dataclass

import pytest

from app.application.sales.inputs import LineInput, SaleInput
from app.application.sales.use_cases.modify_sale import LinePatch, ModifySaleCommand
from app.application.sales.use_cases.record_return import planned_total
from app.application.sales.use_cases.record_sale import RecordSaleCommand
from app.application.sales.views import SaleView
from app.bootstrap.receivables import build_receivables
from app.domain.catalog.article import Article
from app.domain.purchasing.units import EntryUnit
from app.domain.receivables.ids import receivable_id_for_sale
from app.domain.sales.lines import SaleMode
from app.domain.sales.values import SaleKind
from app.domain.shared.errors import ValidationFailed
from app.domain.shared.money import Money
from tests.application.sales.support import MOUSSA
from tests.application.sales.textile_support import STORE, TextileWorld


@dataclass
class World(TextileWorld):
    def __post_init__(self) -> None:
        super().__post_init__()
        self.receivables = build_receivables(self.identity).http

    def credit_meters(
        self, article: Article, *, unit_price: int | None = None, line_total: int | None = None
    ) -> SaleView:
        line = LineInput(
            article_id=article.id,
            quantity="3",
            sale_mode=SaleMode.METER,
            unit_price=unit_price,
            line_total=line_total,
        )
        data = SaleInput(
            kind=SaleKind.CREDIT,
            lines=(line,),
            customer=MOUSSA,
            location_id=self.loc(self.x_owner, STORE),
        )
        view, created = self.sales.record.execute(self.employee, RecordSaleCommand(data=data))
        assert created
        return view


def _bought_wax(world: World) -> Article:
    wax = world.wax()
    world.buy(world.x_owner, wax, "10", 11_000, where=STORE, unit=EntryUnit.PIECE)  # 2 004 /m
    return wax


def test_entered_total_drives_total_receivable_and_margin() -> None:
    world = World()
    wax = _bought_wax(world)
    view = world.credit_meters(wax, line_total=10_000)
    sale = view.sale
    [line] = sale.content.lines
    assert (line.line_total, line.line_total_entered, line.unit_price) == (
        Money(10_000),
        True,
        Money(3_333),  # dérivé : 3 333,33 → 3 333 ; 3 x 3 333 = 9 999 n'est pas le total
    )
    assert (sale.total, sale.paid, sale.remaining) == (Money(10_000), Money(0), Money(10_000))
    assert (line.margin, line.margin_wac) == (Money(3_988), Money(3_988))  # 10 000 - 3 x 2 004
    receivable = world.receivables.get.execute(world.x_owner, receivable_id_for_sale(sale.id))
    assert receivable.receivable.initial_amount == Money(10_000)
    stored = world.sales.get.execute(world.x_owner, sale.id).sale.content.lines[0]
    assert (stored.line_total, stored.line_total_entered) == (Money(10_000), True)


def test_unit_price_path_is_unchanged_and_bad_inputs_are_refused() -> None:
    world = World()
    wax = _bought_wax(world)
    [line] = world.credit_meters(wax, unit_price=3_333).sale.content.lines
    assert (line.line_total, line.line_total_entered) == (Money(9_999), False)
    [agreed] = world.credit_meters(wax, unit_price=3_000, line_total=9_000).sale.content.lines
    assert (agreed.line_total, agreed.line_total_entered) == (Money(9_000), True)
    with pytest.raises(ValidationFailed) as neither:
        world.credit_meters(wax)
    assert neither.value.details == {"field": "lines.unit_price"}
    with pytest.raises(ValidationFailed) as discordant:
        world.credit_meters(wax, unit_price=3_333, line_total=10_000)
    assert discordant.value.details["field"] == "lines.line_total"


def test_modify_by_entered_total_recomputes_receivable_with_frozen_costs() -> None:
    world = World()
    wax = _bought_wax(world)
    sale_id = world.credit_meters(wax, line_total=10_000).sale.id
    patch = {"lines": (LinePatch(line_total=9_000),)}
    command = ModifySaleCommand(sale_id=sale_id, version=1, reason="prix négocié", patch=patch)
    changed = world.sales.modify.execute(world.x_owner, command)
    [line] = changed.sale.content.lines
    assert (line.line_total, line.unit_price, line.line_total_entered) == (
        Money(9_000),
        Money(3_000),
        True,
    )
    assert (line.margin, changed.sale.remaining, changed.sale.version) == (
        Money(2_988),
        Money(9_000),
        2,
    )
    receivable = world.receivables.get.execute(world.x_owner, receivable_id_for_sale(sale_id))
    assert receivable.receivable.initial_amount == Money(9_000)
    back = ModifySaleCommand(
        sale_id=sale_id,
        version=2,
        reason="prix au mètre",
        patch={"lines": (LinePatch(unit_price=3_000),)},
    )
    [computed] = world.sales.modify.execute(world.x_owner, back).sale.content.lines
    assert (computed.line_total, computed.line_total_entered) == (Money(9_000), False)


def test_planned_exchange_total_uses_entered_totals() -> None:
    entered = LineInput(article_id=_bought_wax(World()).id, quantity="3", line_total=10_000)
    priced = LineInput(article_id=entered.article_id, quantity="2.5", unit_price=1_001)
    assert planned_total(SaleInput(kind=SaleKind.CASH, lines=(entered, priced))) == Money(12_503)
    blank = LineInput(article_id=entered.article_id, quantity="1")
    with pytest.raises(ValidationFailed):
        planned_total(SaleInput(kind=SaleKind.CASH, lines=(blank,)))
