"""Changer de nom (décision du 15/12/2026) : un membre, soi-même (`/me`), la boutique."""

import pytest

from app.application.audit.ports import AuditQuery
from app.application.identity.use_cases.authenticate import AuthenticatedUser
from app.application.security.errors import PermissionDenied
from app.application.shops.use_cases.manage_members import UpdateMemberCommand
from app.domain.identity.events import SessionId
from app.domain.shared.errors import Duplicate, ValidationFailed, VersionConflict
from app.domain.shared.ids import DeviceId, ShopId, UserId
from app.domain.shared.roles import Role
from app.domain.shops.ids import MerchantAccountId
from tests.application.shops.support import World

SELLER = "677000002"


def me(user_id: UserId, *, admin: bool = False) -> AuthenticatedUser:
    return AuthenticatedUser(
        user_id=user_id,
        session_id=SessionId.new(),
        device_id=DeviceId.new(),
        is_platform_admin=admin,
        must_change_pin=False,
    )


def renames(world: World, shop_id: ShopId | None) -> list[tuple[str, object, object]]:
    assert shop_id is not None
    entries = world.journal(shop_id, AuditQuery(modules=frozenset({"identity", "shop"})))
    return [(e.summary, c.before, c.after) for e in entries for c in e.changes if c.field == "name"]


def test_owner_renames_a_member_with_only_the_name_and_it_is_journaled() -> None:
    world = World()
    owner = world.owner(world.open_motos())
    added = world.add(owner, SELLER, Role.ACCOUNTANT, name="Paul")
    target, version = added.member.membership.user_id, added.member.membership.version
    view = world.http.members.update(
        owner, target, UpdateMemberCommand(version=version, name="  Paul Ndjock ")
    )
    assert view.name == "Paul Ndjock"
    assert world.user(SELLER).name == "Paul Ndjock"
    assert renames(world, owner.shop_id) == [("Nom modifié", "Paul", "Paul Ndjock")]
    again = world.http.members.update(owner, target, UpdateMemberCommand(version=version, name="P"))
    assert again.name == "P"  # le rattachement n'a pas changé : même version acceptée
    with pytest.raises(VersionConflict):
        world.http.members.update(owner, target, UpdateMemberCommand(version=99, name="X"))


def test_member_rename_refusals() -> None:
    world = World()
    owner = world.owner(world.open_motos())
    accountant = world.member(owner, SELLER, Role.ACCOUNTANT)
    target = accountant.user_id
    version = world.http.members.list(owner)[-1].membership.version
    for bad in ("", "   ", "x" * 121):
        with pytest.raises(ValidationFailed) as caught:
            world.http.members.update(owner, target, UpdateMemberCommand(version=version, name=bad))
        assert caught.value.details["field"] == "name"
    with pytest.raises(PermissionDenied):
        world.http.members.update(
            accountant, target, UpdateMemberCommand(version=version, name="Moi")
        )
    assert world.user(SELLER).name == "Paul"


def test_rename_me_returns_the_me_view_and_works_for_the_platform_admin() -> None:
    world = World()
    opened = world.open_motos()
    auth = world.identity.auth
    view = auth.rename_me.execute(me(opened.owner_id), " Moussa Bello ")
    assert view.name == "Moussa Bello"
    assert [s.shop_name for s in view.shops] == ["Motos Garoua"]
    assert renames(world, opened.shop_id) == [("Nom modifié", "Moussa", "Moussa Bello")]
    with pytest.raises(ValidationFailed):
        auth.rename_me.execute(me(opened.owner_id), "  ")
    admin = auth.rename_me.execute(me(world.admin.user_id, admin=True), "Admin 2")
    assert admin.name == "Admin 2"


def test_owner_renames_the_shop_everywhere_in_one_transaction() -> None:
    world = World()
    opened = world.open_motos()
    owner = world.owner(opened)
    view = world.http.settings.update(owner, {"name": " Motos du Nord "}, 1)
    assert view.shop.name == "Motos du Nord"
    assert world.http.settings.get(owner).shop.name == "Motos du Nord"
    me_view = world.identity.auth.get_me.execute(me(opened.owner_id))
    assert [s.shop_name for s in me_view.shops] == ["Motos du Nord"]
    assert [s.name for s in world.http.platform.list(world.admin)] == ["Motos du Nord"]
    assert account_names(world, opened.account_id) == {"Motos du Nord"}
    assert renames(world, opened.shop_id) == [
        ("Nom de la boutique modifié", "Motos Garoua", "Motos du Nord")
    ]


def test_shop_rename_refusals_leave_everything_unchanged() -> None:
    world = World()
    first = world.open_motos()
    second = world.open_motos(name="Motos Maroua")  # même propriétaire : même compte
    owner = world.owner(second)
    with pytest.raises(Duplicate):
        world.http.settings.update(owner, {"name": "MOTOS garoua", "city": "Kousseri"}, 1)
    kept = world.http.settings.get(owner)
    assert (kept.shop.name, kept.shop.identity.city, kept.version) == ("Motos Maroua", "Garoua", 1)
    assert account_names(world, second.account_id) == {"Motos Garoua", "Motos Maroua"}
    for bad in ("", "   ", "x" * 121, None):
        with pytest.raises(ValidationFailed) as caught:
            world.http.settings.update(owner, {"name": bad}, 1)
        assert caught.value.details["field"] == "name"
    with pytest.raises(VersionConflict):
        world.http.settings.update(owner, {"name": "Autre"}, 7)
    seller = world.member(world.owner(first), SELLER, Role.SELLER, "Garoua")
    with pytest.raises(PermissionDenied):
        world.http.settings.update(seller, {"name": "Volée"}, 1)
    assert renames(world, second.shop_id) == []


def account_names(world: World, account_id: MerchantAccountId) -> set[str]:
    with world.core.platform_uow_factory() as uow:
        return set(uow.merchants.get(account_id).shop_names.values())
