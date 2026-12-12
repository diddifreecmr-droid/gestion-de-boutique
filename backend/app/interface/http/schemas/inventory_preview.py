"""Schémas de l'aperçu d'inventaire « ancien → nouveau » (`POST /inventories/{id}/preview`, T9).

Sans état : la session n'est pas modifiée (ni comptage ni `version`). Chaque ligne demandée
revient avec `theoretical` (stock vendable **actuel** du lieu), `counted`, `gap` et `changed`.
"""

from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class _Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)


class PreviewEntry(_Strict):
    article_id: str = Field(max_length=64)
    quantity: Decimal = Field(max_digits=14, decimal_places=3)


class InventoryPreviewRequest(_Strict):
    counts: list[PreviewEntry] = Field(max_length=5000)


class PreviewLineResponse(_Strict):
    article_id: str
    display_name: str
    stock_unit: str
    theoretical: str
    counted: str
    gap: str
    changed: bool


class InventoryPreviewResponse(_Strict):
    inventory_id: str
    number: str
    version: int
    location_id: str
    location_name: str
    counted_count: int
    changed_count: int
    lines: list[PreviewLineResponse]
