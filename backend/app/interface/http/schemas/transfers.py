"""Schémas des déplacements de stock (`/shops/{id}/transfers`, Motos v2 M4).

Quantités en texte décimal dans l'unité de stock (comme le reste du stock). Un déplacement
porte, par modèle, le nombre envoyé, reçu (cumulé) et ce qui reste en route.
"""

from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

ID = Field(max_length=64)
QUANTITY = Field(max_digits=14, decimal_places=3)
TransferStatusCode = Literal["in_transit", "partially_received", "received", "cancelled"]


class _Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)


class TransferLineRequest(_Strict):
    article_id: str = ID
    quantity: Decimal = QUANTITY


class TransferCreateRequest(_Strict):
    id: str | None = Field(default=None, max_length=64)
    from_location_id: str = ID
    to_location_id: str = ID
    lines: list[TransferLineRequest] = Field(min_length=1, max_length=200)
    note: str | None = Field(default=None, max_length=2000)


class TransferReceiveRequest(_Strict):
    version: int = Field(ge=1)
    lines: list[TransferLineRequest] = Field(min_length=1, max_length=200)
    """Nombre reçu par modèle (0 accepté ; un modèle absent compte 0)."""


class TransferCancelRequest(_Strict):
    version: int = Field(ge=1)
    reason: str | None = Field(default=None, max_length=2000)


class TransferPlace(_Strict):
    id: str
    name: str


class TransferLineResponse(_Strict):
    article_id: str
    display_name: str
    stock_unit: str
    sent: str
    received: str
    remaining: str


class TransferResponse(_Strict):
    id: str
    number: str
    version: int
    status: TransferStatusCode
    from_location: TransferPlace
    to_location: TransferPlace
    note: str | None
    author_id: str
    created_at: datetime
    received_at: datetime | None
    cancelled_at: datetime | None
    total_sent: str
    total_received: str
    total_remaining: str
    can_cancel: bool
    lines: list[TransferLineResponse]


class TransferListResponse(_Strict):
    items: list[TransferResponse]
