"""Ventes par vendeur (`use_cases/sellers.py`) sur les adaptateurs mémoire : ventes annulées et
signalées hors chiffres, totaux par vendeur et globaux, noms des comptes plateforme, tri par
montant vendu, vendeur refusé (`DASHBOARD_READ`)."""

from datetime import UTC, date, datetime

import pytest

from app.application.reporting.periods import PeriodKind
from app.application.reporting.use_cases.sellers import ReadSellers, SellerTotals
from app.application.sales.ports import SaleRepository
from app.application.security.actor import Actor
from app.application.security.errors import PermissionDenied
from app.application.security.policy import Policy
from app.application.security.roles import Role
from app.bootstrap.persistence import MEMORY_REPOSITORIES
from app.domain.identity.phone import PhoneNumber
from app.domain.identity.user import User
from app.domain.sales.cancel_flag import flag_cancelled
from app.domain.shared.ids import DeviceId, ShopId, UserId
from app.infrastructure.persistence.memory.clock import FixedClock
from app.infrastructure.persistence.memory.database import MemoryDatabase
from app.infrastructure.persistence.memory.identity import MemoryIdentityUnitOfWorkFactory
from app.infrastructure.persistence.memory.platform_store import MemoryPlatformStore
from app.infrastructure.persistence.memory.uow import MemoryUnitOfWorkFactory
from tests.contracts.reporting_data import BEFORE, CASH, D, line, sale_of
from tests.contracts.sales_data import SELLER

SHOP = ShopId.new()
NOON = datetime(2026, 11, 10, 12, 0, tzinfo=UTC)


def _user(name: str, phone: str) -> User:
    return User.register(phone=PhoneNumber.parse(phone), name=name, secret_hash="h")


@pytest.fixture
def world() -> tuple[ReadSellers, dict[str, UserId]]:
    owner, bello, cisse = (
        _user("Awa", "+237690000001"),
        _user("Bello", "+237690000002"),
        _user("Cissé", "+237690000003"),
    )
    platform = MemoryIdentityUnitOfWorkFactory(MemoryPlatformStore())
    with platform() as identity:
        for user in (owner, bello, cisse):
            identity.users.add(user)
        identity.commit()
    factory = MemoryUnitOfWorkFactory(MemoryDatabase(), MEMORY_REPOSITORIES)
    flagged = sale_of(SHOP, 2, D, (line(50_000),), (CASH, 50_000), seller=bello.id)
    flag_cancelled(flagged, reason="client parti", performer=SELLER, now=NOON)
    cancelled = sale_of(SHOP, 4, D, (line(30_000),), (CASH, 30_000), seller=cisse.id)
    cancelled.cancel("doublon", refund_payments=False, performer=SELLER, now=NOON)
    sales = [
        sale_of(SHOP, 1, D, (line(100_000),), (CASH, 100_000), seller=bello.id),
        flagged,
        sale_of(SHOP, 3, D, (line(70_000),), (CASH, 70_000), seller=cisse.id),
        cancelled,
    ]
    with factory(SHOP) as uow:
        for sale in sales:
            SaleRepository.within(uow).add(sale)
        uow.commit()
    clock = FixedClock(NOON)
    read = ReadSellers(factory, platform, Policy(clock=clock.now), clock)
    return read, {"owner": owner.id, "bello": bello.id, "cisse": cisse.id}


def _actor(user_id: UserId, role: Role) -> Actor:
    return Actor.member(user_id=user_id, device_id=DeviceId.new(), shop_id=SHOP, role=role)


def test_owner_reads_sales_per_seller_without_cancelled_or_flagged_sales(
    world: tuple[ReadSellers, dict[str, UserId]],
) -> None:
    read, ids = world
    report = read.execute(_actor(ids["owner"], Role.OWNER), PeriodKind.TODAY)
    assert (report.period.first_day, report.period.last_day) == (D, D)
    assert [(s.name, s.user_id, s.sales_count, s.sold, s.collected) for s in report.sellers] == [
        ("Bello", ids["bello"], 1, 100_000, 100_000),  # vente signalée exclue
        ("Cissé", ids["cisse"], 1, 70_000, 70_000),  # vente annulée le jour même : net zéro
    ]
    assert report.totals == SellerTotals(sales_count=2, sold=170_000, collected=170_000)


def test_period_without_sales_lists_nobody(world: tuple[ReadSellers, dict[str, UserId]]) -> None:
    read, ids = world
    report = read.execute(_actor(ids["owner"], Role.OWNER), PeriodKind.CUSTOM, BEFORE, BEFORE)
    assert report.sellers == []
    assert report.totals == SellerTotals(sales_count=0, sold=0, collected=0)


def test_seller_is_refused(world: tuple[ReadSellers, dict[str, UserId]]) -> None:
    read, ids = world
    with pytest.raises(PermissionDenied):
        read.execute(_actor(ids["bello"], Role.SELLER), PeriodKind.TODAY)


def test_unknown_seller_account_fails_fast() -> None:
    platform = MemoryIdentityUnitOfWorkFactory(MemoryPlatformStore())
    factory = MemoryUnitOfWorkFactory(MemoryDatabase(), MEMORY_REPOSITORIES)
    ghost = sale_of(SHOP, 1, D, (line(100_000),), (CASH, 100_000), seller=UserId.new())
    with factory(SHOP) as uow:
        SaleRepository.within(uow).add(ghost)
        uow.commit()
    clock = FixedClock(NOON)
    read = ReadSellers(factory, platform, Policy(clock=clock.now), clock)
    with pytest.raises(Exception, match=r"(?i)introuvable|not found|user"):
        read.execute(_actor(UserId.new(), Role.OWNER), PeriodKind.CUSTOM, date(2026, 11, 10), D)
