"""« Tissus les plus vendus » (textile v2, T15 / B9 ; parcours tableau de bord, ordinateur) :
classement par chiffre d'affaires des lignes vendues de la période, tiré des sommes de
`MarginQueries.sold_by_article` (ventes non annulées, non signalées ; coûts **ignorés** ici).

Regroupement : un article qui porte un tissu (`fabric`, Textile : un article par couleur) compte
avec **toutes ses couleurs** sous le tissu, clé `fabric` (le catalogue n'a pas d'identifiant de
tissu : le nom est la clé) ; un article sans tissu (motos, prêt-à-porter) compte seul, clé
`article_id`. `quantity` : unité de stock (mètres en Textile). Tri : vendu décroissant, puis nom.
"""

from collections import defaultdict
from collections.abc import Iterable, Sequence
from dataclasses import dataclass
from decimal import Decimal

from app.application.reporting.margin_ports import ArticleDaySales
from app.domain.catalog.ids import ArticleId
from app.domain.shared.quantity import StockUnit

DEFAULT_LIMIT = 5
MAX_LIMIT = 50

type GroupKey = tuple[str | None, ArticleId | None]
"""`(tissu, None)` pour un tissu, `(None, article)` pour un article sans tissu."""


@dataclass(frozen=True, slots=True, kw_only=True)
class TopItem:
    fabric: str | None
    """Clé de regroupement d'un tissu (toutes les couleurs) ; `None` pour un article seul."""
    article_id: ArticleId | None
    """Clé de regroupement d'un article sans tissu ; `None` pour un tissu."""
    name: str
    colors: int
    """Articles (couleurs) regroupés : 1 pour un article seul."""
    stock_unit: StockUnit
    quantity: Decimal
    sold: int


def _key(row: ArticleDaySales) -> GroupKey:
    return (row.fabric, None) if row.fabric is not None else (None, row.article_id)


def _item(key: GroupKey, group: Sequence[ArticleDaySales]) -> TopItem:
    fabric, article_id = key
    last = group[-1]
    return TopItem(
        fabric=fabric,
        article_id=article_id,
        name=last.name if fabric is None else fabric,
        colors=len({r.article_id for r in group}),
        stock_unit=last.stock_unit,
        quantity=sum((r.quantity for r in group), Decimal(0)),
        sold=sum(r.revenue for r in group),
    )


def top_sold(rows: Iterable[ArticleDaySales], limit: int = DEFAULT_LIMIT) -> list[TopItem]:
    """Les `limit` tissus ou articles les plus vendus (chiffre d'affaires décroissant)."""
    if not 1 <= limit <= MAX_LIMIT:
        msg = f"Nombre de tissus demandé invalide : {limit} (entre 1 et {MAX_LIMIT})"
        raise ValueError(msg)
    groups: dict[GroupKey, list[ArticleDaySales]] = defaultdict(list)
    for row in rows:
        groups[_key(row)].append(row)
    items = [_item(key, group) for key, group in groups.items()]
    return sorted(items, key=lambda i: (-i.sold, i.name))[:limit]
