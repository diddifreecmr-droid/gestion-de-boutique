"""Schémas des fournisseurs (specs § 6.3 ; Textile v2, T18) : liste et fiche avec le reste dû,
achats (coût, versé, reste) et paiements reçus ; règlement réparti `POST /suppliers/{id}/payments`.
Montants entiers FCFA. Propriétaire et comptable seulement (vendeur et chauffeur : 403)."""

from datetime import date, datetime

from pydantic import Field

from app.interface.http.schemas.purchasing import (
    PurchaseResponse,
    PurchaseTotalsResponse,
    SupplierResponse,
)
from app.interface.http.schemas.purchasing_requests import REF, TEXT, _Strict


class SupplierAccountResponse(SupplierResponse):
    balance: int
    """Reste dû au fournisseur : somme des restes de ses achats valides (annulés exclus)."""


class SupplierPurchaseBalanceResponse(_Strict):
    id: str
    number: str
    invoice_ref: str | None
    purchase_date: date
    total: int
    paid_total: int
    balance: int


class SupplierPaymentLineResponse(_Strict):
    id: str
    paid_on: date
    amount: int
    mode_id: str
    mode_name: str | None
    """Nom du mode de paiement ; nul si le mode n'existe plus dans la boutique."""
    reference: str | None
    purchase_id: str
    purchase_number: str
    invoice_ref: str | None
    settlement_id: str | None
    """Règlement fournisseur qui regroupe cette part ; nul pour un paiement noté achat par achat."""
    recorded_at: datetime


class SupplierListResponse(_Strict):
    items: list[SupplierAccountResponse]


class SupplierSheetResponse(_Strict):
    supplier: SupplierAccountResponse
    first_day: date
    last_day: date
    totals: PurchaseTotalsResponse
    """Total acheté sur la période (achats valides)."""
    purchases: list[PurchaseResponse]
    """Achats de la période filtrée (annulés compris, comme la liste des achats)."""
    balance: int
    """Reste dû au fournisseur, toute période."""
    account: list[SupplierPurchaseBalanceResponse]
    """Achats valides du fournisseur avec coût, versé et reste, du plus récent au plus ancien."""
    payments: list[SupplierPaymentLineResponse]
    """Paiements reçus par le fournisseur, du plus récent au plus ancien."""


class SupplierPaymentRequest(_Strict):
    amount: int
    mode_id: str = REF
    paid_on: date | None = None
    reference: str | None = Field(default=None, max_length=64)
    note: str | None = TEXT


class AllocationResponse(_Strict):
    purchase_id: str
    purchase_number: str
    invoice_ref: str | None
    amount: int
    remaining: int
    """Reste à payer sur cet achat après cette part."""


class SupplierPaymentResultResponse(_Strict):
    payment_id: str
    """Identifiant du règlement (regroupe les parts, `settlement_id` des paiements)."""
    supplier_id: str
    amount: int
    paid_on: date
    allocations: list[AllocationResponse]
    """Du plus ancien achat non soldé au plus récent ; la dernière part peut être partielle."""
    remaining_balance: int
    """Reste dû au fournisseur après ce règlement."""
