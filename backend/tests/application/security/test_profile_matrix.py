"""Les cellules de la matrice ne dépendent plus du type de boutique (décision du 2026-12-12).

Du 2026-11-15 au 2026-12-12, « seul le gérant voit le stock » retirait `STOCK_READ` au vendeur
en Prêt-à-porter et Textile. Le parcours Stock (étape 0 bis) le lui rend : il lit les quantités
dans tous les profils, sans coûts (`COST_READ`, champ) ni écriture (cellules « — » du CDC).
Motos et un acteur sans profil (matrice du CDC) : inchangés.
"""

import pytest

from app.application.security.access import Access
from app.application.security.actor import Actor
from app.application.security.errors import PermissionDenied
from app.application.security.permissions import Permission
from app.application.security.role_matrix import ROLE_MATRIX
from app.application.security.roles import Role
from app.domain.profiles.profile import ProfileCode
from app.domain.shared.ids import DeviceId, UserId
from tests.application.security.support import SHOP, fixed_policy

PROFILES = [None, *ProfileCode]
STOCK_ROLES = {Role.OWNER: Access.ALL, Role.SELLER: Access.READ, Role.ACCOUNTANT: Access.ALL}
SELLER_DENIED_ON_STOCK = (
    Permission.INVENTORY_MANAGE,
    Permission.STOCK_ADJUST,
    Permission.PURCHASE_WRITE,
    Permission.ARTICLE_WRITE,
    Permission.STOCK_VALUE_READ,
    Permission.STOCK_HISTORY_READ,
)


def _actor(role: Role, profile: ProfileCode | None) -> Actor:
    return Actor.member(
        user_id=UserId.new(), device_id=DeviceId.new(), shop_id=SHOP, role=role, profile=profile
    )


@pytest.mark.parametrize("profile", PROFILES, ids=lambda p: str(p))
@pytest.mark.parametrize("role", list(Role), ids=lambda r: r.value)
@pytest.mark.parametrize("permission", list(Permission), ids=lambda p: p.value)
def test_cell_by_profile(profile: ProfileCode | None, role: Role, permission: Permission) -> None:
    policy, actor = fixed_policy(), _actor(role, profile)
    expected = ROLE_MATRIX[permission][role]  # la cellule du CDC, quel que soit le profil
    if expected is Access.NONE:
        with pytest.raises(PermissionDenied):
            policy.require(actor, permission)
    else:
        assert policy.require(actor, permission) is expected


@pytest.mark.parametrize("profile", PROFILES, ids=lambda p: str(p))
@pytest.mark.parametrize(("role", "access"), STOCK_ROLES.items(), ids=lambda v: str(v))
def test_stock_readable_in_every_profile(
    profile: ProfileCode | None, role: Role, access: Access
) -> None:
    policy, actor = fixed_policy(), _actor(role, profile)
    assert policy.require(actor, Permission.STOCK_READ) is access
    assert policy.require(actor, Permission.ARTICLE_READ) is access  # la vente liste toujours


@pytest.mark.parametrize("profile", PROFILES, ids=lambda p: str(p))
def test_seller_never_writes_stock_nor_reads_costs(profile: ProfileCode | None) -> None:
    policy, actor = fixed_policy(), _actor(Role.SELLER, profile)
    assert policy.can_read_field(actor, Permission.COST_READ) is False
    for permission in SELLER_DENIED_ON_STOCK:
        with pytest.raises(PermissionDenied):
            policy.require(actor, permission)


def test_actor_profile_is_typed() -> None:
    with pytest.raises(TypeError):
        _actor(Role.SELLER, "textile")  # type: ignore[arg-type]  # refus prouvé
