"""Classement « Tissus les plus vendus » (`application/reporting/top_fabrics.py`) : un tissu
regroupe toutes ses couleurs, un article sans tissu compte seul, tri par chiffre d'affaires,
`limit` borné."""

from datetime import date
from decimal import Decimal

import pytest

from app.application.reporting.margin_ports import ArticleDaySales
from app.application.reporting.top_fabrics import MAX_LIMIT, top_sold
from app.domain.catalog.ids import ArticleId
from app.domain.shared.quantity import StockUnit

D1, D2 = date(2026, 11, 9), date(2026, 11, 10)
RED, BLUE, WAX, MOTO = ArticleId.new(), ArticleId.new(), ArticleId.new(), ArticleId.new()


def _row(day: date, article: ArticleId, name: str, fabric: str | None, qty: str, price: int,
         unit: StockUnit = StockUnit.METER) -> ArticleDaySales:  # fmt: skip
    quantity = Decimal(qty)
    revenue = int(quantity * price)
    return ArticleDaySales(
        day=day, article_id=article, name=name, fabric=fabric, stock_unit=unit,
        roll_length_m=None, quantity=quantity, costed_quantity=quantity, revenue=revenue,
        costed_revenue=revenue, cost=0,
    )  # fmt: skip


ROWS = [
    _row(D1, RED, "Djampar — Rouge", "Djampar", "5", 1_500),
    _row(D2, RED, "Djampar — Rouge", "Djampar", "2.5", 1_500),
    _row(D2, BLUE, "Djampar — Bleu", "Djampar", "10", 1_500),
    _row(D2, WAX, "Wax hollandais", None, "4", 2_500),
    _row(D2, MOTO, "Haojue HJ125-8", None, "1", 780_000, unit=StockUnit.UNIT),
]


def test_fabrics_group_all_their_colors_and_lone_articles_stand_alone() -> None:
    items = top_sold(ROWS)
    assert [(i.name, i.sold) for i in items] == [
        ("Haojue HJ125-8", 780_000),
        ("Djampar", 26_250),
        ("Wax hollandais", 10_000),
    ]
    moto, djampar, wax = items
    assert (djampar.fabric, djampar.article_id, djampar.colors) == ("Djampar", None, 2)
    assert (djampar.quantity, djampar.stock_unit) == (Decimal("17.5"), StockUnit.METER)
    assert (wax.fabric, wax.article_id, wax.colors, wax.quantity) == (None, WAX, 1, Decimal(4))
    assert (moto.article_id, moto.stock_unit, moto.quantity) == (MOTO, StockUnit.UNIT, Decimal(1))


def test_limit_keeps_the_best_sellers_and_rejects_nonsense() -> None:
    assert [i.name for i in top_sold(ROWS, 1)] == ["Haojue HJ125-8"]
    assert top_sold([], 5) == []
    for limit in (0, -1, MAX_LIMIT + 1):
        with pytest.raises(ValueError, match="Nombre de tissus"):
            top_sold(ROWS, limit)


def test_ties_are_broken_by_name() -> None:
    tied = [
        _row(D1, WAX, "Wax hollandais", None, "2", 1_000),
        _row(D1, BLUE, "Bazin — Bleu", "Bazin", "2", 1_000),
    ]
    assert [i.name for i in top_sold(tied)] == ["Bazin", "Wax hollandais"]
