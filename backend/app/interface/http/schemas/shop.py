"""Schémas du profil et des réglages d'une boutique (`/shops/{id}/profile`, `/settings`).

`SettingsPatch` : modification partielle, seuls les champs **présents** changent (un champ
facultatif à `null` est effacé) ; `version` obligatoire (409 si l'objet a changé).
"""

from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.domain.profiles.printing import ReceiptFormat


class _Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)


class RoleResponse(_Strict):
    code: str
    label: str


class MenuEntryResponse(_Strict):
    code: str
    label: str
    module: str
    children: list["MenuEntryResponse"]


class FieldResponse(_Strict):
    code: str
    label: str
    kind: str
    required: bool
    unique: bool
    choices: list[str]


class ShopHeaderResponse(_Strict):
    name: str
    city: str
    phone: str
    address: str | None
    niu: str | None
    rccm: str | None


class ReceiptSettingsResponse(_Strict):
    format: str
    print_profile: str
    paper_width_mm: int
    printable_width_mm: int
    margin_mm: int
    font_size_pt: int
    show_logo: bool
    copies: int
    footer_message: str | None
    header: ShopHeaderResponse


class SaleShortcutResponse(_Strict):
    """Raccourci de longueur à la vente (RG-X05) ; calcul : `domain/profiles/textile.py`.

    `piece` : 1 pièce « à la pièce » si l'article se vend à la pièce, sinon la longueur de la
    pièce au mètre ; `half_piece` : moitié de la longueur de la pièce, au mètre ; `length` :
    `length_m` mètres. Longueur de pièce absente : `yards` x 0,9144. Arrondi au dixième, demi
    vers le haut (pièce de 5,49 m → demi-pièce 2,7 m).
    """

    code: str
    label: str
    basis: str
    length_m: str | None
    yards: str | None


class ShopLogoResponse(_Strict):
    url: str
    """Lien signé court vers l'image (60 s) : à charger aussitôt, puis garder en mémoire."""
    expires_at: datetime


class ProfileResponse(_Strict):
    shop_id: str
    profile_code: str
    profile_version: int
    profile_label: str
    enabled_modules: list[str]
    roles: list[RoleResponse]
    role: str | None
    role_label: str | None
    menu: list[MenuEntryResponse]
    article_fields: list[FieldResponse]
    sale_fields: list[FieldResponse]
    sale_shortcuts: list[SaleShortcutResponse]
    """Raccourcis de longueur (Textile : rouleau, demi-rouleau, 1, 2, 3 m) ; vide sinon."""
    stock_units: list[str]
    piece_label: str
    """Mot de l'unité « pièce » à afficher (Textile : « rouleau », sinon « pièce »)."""
    refused_when_out_of_stock: bool
    """Vrai (Motos) : vente refusée si le stock manque ; faux : la vente passe toujours."""
    stock_reserved_to_owner: bool
    """Vrai (Prêt-à-porter, Textile) : seul le gérant voit les quantités de stock."""
    receipt: ReceiptSettingsResponse
    min_price_enabled: bool
    min_price_requires_approval: bool
    exchange_days: int | None
    """Délai d'échange (journées) ; `null` = sans limite (UC-PAP-01)."""
    employee_exchange_allowed: bool
    """Vrai : le vendeur peut échanger ses ventes dans le délai (QC-4, bouton « Échanger »)."""
    default_location_id: str | None
    logo: ShopLogoResponse | None
    """Logo de la boutique (specs § 15.1) ; `null` : logo générique aux initiales."""
    entitlements: dict[str, bool]
    """Droits d'offre de la boutique ; le mode dev local ouvre l'offline-first explicitement."""


class SettingsResponse(_Strict):
    version: int
    receipt_format: str
    print_profile: str
    paper_width_mm: int
    printable_width_mm: int
    margin_mm: int
    font_size_pt: int
    show_logo: bool
    footer_message: str | None
    copies: int
    low_stock_threshold: str
    min_price_enabled: bool
    min_price_requires_approval: bool
    exchange_days: int | None
    employee_exchange_allowed: bool
    truck_silent_hours: int | None
    transfer_in_transit_days: int | None
    reception_location_id: str | None
    logo_attachment_id: str | None
    header: ShopHeaderResponse


class SettingsPatch(_Strict):
    version: int = Field(ge=1)
    receipt_format: ReceiptFormat | None = None
    paper_width_mm: int | None = None
    printable_width_mm: int | None = None
    margin_mm: int | None = None
    font_size_pt: int | None = None
    show_logo: bool | None = None
    footer_message: str | None = Field(default=None, max_length=1000)
    copies: int | None = None
    low_stock_threshold: Decimal | None = None
    min_price_enabled: bool | None = None
    min_price_requires_approval: bool | None = None
    exchange_days: int | None = None
    employee_exchange_allowed: bool | None = None
    truck_silent_hours: int | None = None
    transfer_in_transit_days: int | None = None
    reception_location_id: str | None = Field(default=None, max_length=64)
    logo_attachment_id: str | None = Field(default=None, max_length=64)
    """Pièce jointe `shop` (JPG ou PNG) envoyée par `POST /attachments` ; `null` la retire."""
    name: str | None = Field(default=None, max_length=200)
    """Nom de la boutique (1 à 120 caractères ; 409 `DUPLICATE` s'il est pris dans le compte)."""
    city: str | None = Field(default=None, max_length=200)
    phone: str | None = Field(default=None, max_length=32)
    address: str | None = Field(default=None, max_length=1000)
    niu: str | None = Field(default=None, max_length=100)
    rccm: str | None = Field(default=None, max_length=100)
