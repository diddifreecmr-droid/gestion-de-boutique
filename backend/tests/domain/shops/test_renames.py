"""Nom de la boutique changé par le propriétaire (décision du 15/12/2026) : `Shop` et compte."""

from dataclasses import replace
from datetime import UTC, datetime

import pytest

from app.domain.audit.values import FieldChange, Performer
from app.domain.identity.phone import PhoneNumber
from app.domain.profiles.motos import MOTOS
from app.domain.shared.errors import Duplicate, ValidationFailed
from app.domain.shared.ids import ShopId, UserId
from app.domain.shops.account import MerchantAccount
from app.domain.shops.events import SettingsChanged
from app.domain.shops.ids import MerchantAccountId
from app.domain.shops.shop import Shop, ShopIdentity

NOW = datetime(2026, 12, 15, 9, 0, tzinfo=UTC)
WHO = Performer(UserId.new(), "owner")


def opened(name: str = "Motos") -> Shop:
    identity = ShopIdentity(name=name, city="Garoua", phone=PhoneNumber.parse("222000000"))
    shop = Shop.open(
        shop_id=ShopId.new(),
        account_id=MerchantAccountId.new(),
        profile_code=MOTOS.code,
        identity=identity,
        modules=MOTOS.modules,
        performer=WHO,
        now=NOW,
    )
    shop.events.pull()
    return shop


def test_owner_renames_the_shop_with_old_and_new_name_in_the_journal() -> None:
    shop = opened()
    renamed = replace(shop.identity, name="  Motos  du Nord ")
    assert shop.update_identity(renamed, performer=WHO, now=NOW)
    assert shop.name == "Motos du Nord"
    (event,) = shop.events.pull()
    assert isinstance(event, SettingsChanged)
    assert event.summary == "Nom de la boutique modifié"
    assert event.changes == (FieldChange("name", "Motos", "Motos du Nord"),)
    assert event.entity.number == "Motos du Nord"


def test_name_and_header_together_and_unchanged_name() -> None:
    shop = opened()
    both = replace(shop.identity, name="Motos 2", city="Maroua")
    assert shop.update_identity(both, performer=WHO, now=NOW)
    (event,) = shop.events.pull()
    assert isinstance(event, SettingsChanged)
    assert event.summary == "Nom et en-tête du reçu modifiés"
    assert {c.field for c in event.changes} == {"name", "city"}
    assert not shop.update_identity(replace(shop.identity), performer=WHO, now=NOW)


@pytest.mark.parametrize("bad", ["", "   ", "x" * 121, None])
def test_empty_or_too_long_shop_name_is_refused(bad: object) -> None:
    shop = opened()
    with pytest.raises(ValidationFailed) as caught:
        replace(shop.identity, name=bad)  # type: ignore[arg-type]  # None testé
    assert caught.value.details["field"] == "name"


def test_account_copy_follows_the_rename_and_keeps_names_unique() -> None:
    account = MerchantAccount.create(name="Moussa", phone=PhoneNumber.parse("690000001"))
    first, second = ShopId.new(), ShopId.new()
    account.register_shop(first, "Motos Garoua")
    account.register_shop(second, "Motos Maroua")
    account.rename_shop(first, "MOTOS garoua")  # sa propre casse : permis
    account.rename_shop(first, "Motos du Nord")
    assert account.shop_names[first] == "Motos du Nord"
    with pytest.raises(Duplicate) as caught:
        account.rename_shop(second, "motos du nord")
    assert caught.value.details == {"constraint": "shop_name_in_account", "field": "name"}
    account.register_shop(ShopId.new(), "Motos Garoua")  # l'ancien nom est libéré
    with pytest.raises(LookupError):
        account.rename_shop(ShopId.new(), "Ailleurs")
