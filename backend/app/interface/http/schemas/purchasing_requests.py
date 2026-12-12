"""Corps de requête du module Achats (specs § 6.3, § 6.1) : `id` client idempotent (rejeu →
200), montants entiers FCFA, quantités en chaînes décimales (`"9.1"`), `PATCH` + `version` +
`reason`. Prix du lot `line_total` et acompte `payments[]` à la création (Textile v2, T8).
"""

from datetime import date

from pydantic import BaseModel, ConfigDict, Field

from app.domain.purchasing.lines import FeeKind
from app.domain.purchasing.units import EntryUnit

ID = Field(default=None, max_length=64)
REF = Field(max_length=64)
TEXT = Field(default=None, max_length=500)


class _Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)


class LineRequest(_Strict):
    article_id: str = REF
    quantity: str = Field(max_length=16)
    unit: EntryUnit | None = None
    """Unité saisie (UNIT, PIECE, METER, YARD) ; absente : unité de stock de l'article."""
    unit_price: int | None = None
    """Prix de l'unité saisie ; facultatif si `line_total` est donné (dérivé, demi vers le haut)."""
    line_total: int | None = None
    """Prix du lot (T8) : total exact de la ligne. Les deux absents → 400 ; incohérents → 400."""


class FeeRequest(_Strict):
    kind: FeeKind
    amount: int
    label: str | None = Field(default=None, max_length=120)


class PurchasePaymentRequest(_Strict):
    """Acompte noté avec l'achat (T8), daté du jour d'achat."""

    amount: int
    mode_id: str = REF
    reference: str | None = Field(default=None, max_length=64)


class PurchaseCreateRequest(_Strict):
    id: str | None = ID
    lines: list[LineRequest] = Field(min_length=1, max_length=100)
    fees: list[FeeRequest] = Field(default_factory=list, max_length=20)
    payments: list[PurchasePaymentRequest] = Field(default_factory=list, max_length=20)
    purchase_date: date | None = None
    location_id: str | None = ID
    """Absent : lieu de réception par défaut (réglage de la boutique, Q-01)."""
    supplier_id: str | None = ID
    invoice_ref: str | None = Field(default=None, max_length=64)
    invoice_photo_id: str | None = ID
    note: str | None = TEXT
    confirm_price_gap: bool = False
    """Vrai après l'avertissement `PRICE_GAP_CONFIRMATION_REQUIRED` (écart > 30 %)."""


class PurchasePatch(_Strict):
    version: int
    reason: str = Field(max_length=500)
    lines: list[LineRequest] | None = Field(default=None, min_length=1, max_length=100)
    fees: list[FeeRequest] | None = Field(default=None, max_length=20)
    purchase_date: date | None = None
    location_id: str | None = ID
    supplier_id: str | None = ID
    invoice_ref: str | None = Field(default=None, max_length=64)
    invoice_photo_id: str | None = ID
    note: str | None = TEXT
    confirm_price_gap: bool = False


class PurchaseCancelRequest(_Strict):
    reason: str = Field(max_length=500)


class PaymentRequest(_Strict):
    id: str | None = ID
    amount: int
    mode_id: str = REF
    paid_on: date | None = None
    reference: str | None = Field(default=None, max_length=64)
