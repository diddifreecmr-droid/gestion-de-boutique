"""UC-SOC-06 — Régler la boutique (propriétaire ; recette SET-01, SET-02).

Lecture et modification des réglages (`SETTINGS_MANAGE`) et de l'en-tête du reçu (nom,
ville, téléphone, adresse, NIU, RCCM). Modification **partielle** : seuls les champs fournis
changent (un champ facultatif envoyé à `null` est effacé), avec la `version` lue (409 sinon). Chaque
champ modifié est inscrit au journal avec son avant/après. Changer le format du reçu sans
fournir la mise en page reprend celle du profil d'impression du format (specs § 9.1). Le lieu
de réception des achats (Q-01) doit être un lieu actif de la boutique ; le logo
(`logo_attachment_id`, `null` pour le retirer) une image JPG ou PNG de la boutique.

**Nom de la boutique** (décision du 15/12/2026, autrefois réservé à la console) : sa seule
source est la boutique (`shop.name` : `GET /me`, console plateforme, reçus le lisent) ; le
compte commerçant en garde une copie pour l'unicité au compte (`shop_names`), mise à jour dans
la **même transaction** (unité plateforme jointe) : un nom déjà pris → 409 `DUPLICATE`.
"""

from collections.abc import Mapping
from dataclasses import dataclass, fields, replace
from datetime import datetime
from typing import Any

from app.application.identity.uow import IdentityUnitOfWork, IdentityUnitOfWorkFactory
from app.application.ports.clock import Clock
from app.application.ports.uow import UnitOfWork
from app.application.security.actor import Actor
from app.application.security.permissions import Permission
from app.application.security.policy import Policy
from app.application.shops.context import actor_shop, performer_of, require_version
from app.application.shops.logo import require_logo
from app.application.shops.ports import LocationRepository, ShopRepository, ShopSettingsRepository
from app.domain.audit.values import Performer
from app.domain.identity.phone import PhoneNumber
from app.domain.profiles.printing import ReceiptFormat, print_profile_of
from app.domain.shared.errors import ValidationFailed
from app.domain.shops.ids import LocationId
from app.domain.shops.settings import SettingsValues
from app.domain.shops.shop import Shop

HEADER_FIELDS = frozenset({"name", "city", "phone", "address", "niu", "rccm"})
LAYOUT_FIELDS = frozenset(
    {"paper_width_mm", "printable_width_mm", "margin_mm", "font_size_pt", "show_logo"}
)
SETTINGS_FIELDS = frozenset(item.name for item in fields(SettingsValues))


@dataclass(frozen=True, slots=True, kw_only=True)
class SettingsView:
    shop: Shop
    values: SettingsValues
    version: int


class ShopSettingsUseCase:
    def __init__(
        self, uow_factory: IdentityUnitOfWorkFactory, policy: Policy, clock: Clock
    ) -> None:
        self._uow_factory = uow_factory
        self._policy = policy
        self._clock = clock

    def get(self, actor: Actor) -> SettingsView:
        self._policy.require(actor, Permission.SETTINGS_MANAGE)
        with self._uow_factory() as uow, uow.join_shop(actor_shop(actor)) as shop_uow:
            return self._view(shop_uow)

    def update(self, actor: Actor, patch: Mapping[str, Any], version: int) -> SettingsView:
        self._policy.require(actor, Permission.SETTINGS_MANAGE)
        unknown = set(patch) - SETTINGS_FIELDS - HEADER_FIELDS
        if unknown:
            msg = "Réglage inconnu"
            raise ValidationFailed(msg, details={"fields": sorted(unknown)})
        performer, now = performer_of(actor), self._clock.now()
        header: dict[str, Any] = {k: v for k, v in patch.items() if k in HEADER_FIELDS}
        with self._uow_factory() as uow:
            with uow.join_shop(actor_shop(actor)) as shop_uow:
                repository = ShopSettingsRepository.within(shop_uow)
                settings = repository.current()
                require_version(settings.version, version)
                values = self._new_values(shop_uow, settings.values, patch)
                changed = settings.change(values, performer=performer, now=now)
                if changed:
                    repository.update(settings)
                before = ShopRepository.within(shop_uow).current().name
                if header and _update_header(shop_uow, header, performer, now):
                    changed = True
                view = self._view(shop_uow)
                if changed:
                    shop_uow.commit()
            if view.shop.name != before:
                _rename_in_account(uow, view.shop)
            if changed:
                uow.commit()
        return view

    @staticmethod
    def _new_values(
        uow: UnitOfWork, current: SettingsValues, patch: Mapping[str, Any]
    ) -> SettingsValues:
        changes: dict[str, Any] = {k: v for k, v in patch.items() if k in SETTINGS_FIELDS}
        if "receipt_format" in changes and not LAYOUT_FIELDS & set(changes):
            layout = print_profile_of(ReceiptFormat(str(changes["receipt_format"]))).layout
            changes |= {name: getattr(layout, name) for name in LAYOUT_FIELDS}
        location = changes.get("reception_location_id")
        if location is not None:
            if not isinstance(location, LocationId):
                msg = "reception_location_id doit être un LocationId"
                raise TypeError(msg)
            if not LocationRepository.within(uow).get(location).active:
                msg = "Le lieu de réception doit être un lieu actif"
                raise ValidationFailed(msg, details={"field": "reception_location_id"})
        logo = changes.get("logo_attachment_id")
        if logo is not None:
            require_logo(uow, logo)
        return replace(current, **changes)

    @staticmethod
    def _view(uow: UnitOfWork) -> SettingsView:
        settings = ShopSettingsRepository.within(uow).current()
        shop = ShopRepository.within(uow).current()
        return SettingsView(shop=shop, values=settings.values, version=settings.version)


def _update_header(
    uow: UnitOfWork, header: dict[str, Any], performer: Performer, now: datetime
) -> bool:
    """Nom et en-tête du reçu ; `False` si rien ne change."""
    shops = ShopRepository.within(uow)
    shop = shops.current()
    if "phone" in header:
        header = {**header, "phone": PhoneNumber.parse(str(header["phone"]))}
    if not shop.update_identity(replace(shop.identity, **header), performer=performer, now=now):
        return False
    shops.update(shop)
    return True


def _rename_in_account(uow: IdentityUnitOfWork, shop: Shop) -> None:
    """Copie du nom au compte commerçant (unicité au compte), même transaction."""
    account = uow.merchants.get(shop.account_id)
    account.rename_shop(shop.id, shop.name)
    uow.merchants.update(account)
