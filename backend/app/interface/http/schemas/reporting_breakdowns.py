"""Réponses « Ventes par vendeur » et « Tissus les plus vendus » du gérant (textile v2, T15 / B9) :
`GET /shops/{id}/dashboard/sellers` et `GET /shops/{id}/dashboard/top-fabrics`.

Propriétaire seul. Montants en entiers FCFA ; quantités en chaînes décimales (unité de stock :
mètres en Textile). Un tissu regroupe toutes ses couleurs : `fabric` est sa clé et `article_id`
vaut `null` ; un article sans tissu est seul : `article_id` est sa clé et `fabric` vaut `null`.
"""

from uuid import UUID

from pydantic import BaseModel, ConfigDict

from app.interface.http.schemas.reporting import PeriodOut


class _Out(BaseModel):
    model_config = ConfigDict(frozen=True)


class SellerOut(_Out):
    user_id: UUID
    name: str
    sales_count: int
    sold: int
    collected: int


class SellerTotalsOut(_Out):
    sales_count: int
    sold: int
    collected: int


class SellersResponse(_Out):
    period: PeriodOut
    sellers: list[SellerOut]
    totals: SellerTotalsOut


class TopFabricOut(_Out):
    fabric: str | None
    article_id: UUID | None
    name: str
    colors: int
    stock_unit: str
    quantity: str
    sold: int


class TopFabricsResponse(_Out):
    period: PeriodOut
    limit: int
    items: list[TopFabricOut]
