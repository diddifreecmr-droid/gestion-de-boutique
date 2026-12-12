"""B1 (textile v2) — filtre `payment_family` de la liste des ventes et modes de départ.

Une vente correspond si **un** de ses paiements a un mode de la famille ; sans filtre, la liste
est inchangée. Chaque vente garde son mode réel (rien n'est converti).
"""

import pytest

from app.application.ports.pagination import PageRequest
from app.application.sales.search import SaleCriteria
from app.application.shops.ports import PaymentModeRepository
from app.domain.shared.money import Money
from app.domain.shops.values import PaymentModeFamily
from tests.application.sales.test_record_sale import bought
from tests.application.shops.support import World
from tests.application.shops.test_change_profile import open_profile

MOBILE = PaymentModeFamily.MOBILE_MONEY


def test_family_filter_groups_orange_and_mtn_and_keeps_real_modes() -> None:
    world, owner, _, seller, hj = bought()
    cash = world.cash(seller, hj, 700_000)
    orange, _ = world.record(
        seller, world.line(hj, 710_000, 1), payments=world.pay(seller, ("Orange Money", 710_000))
    )
    mixed, _ = world.record(
        seller,
        world.line(hj, 720_000, 1),
        payments=world.pay(seller, ("Espèces", 20_000), ("MTN Mobile Money", 700_000)),
    )
    everyone = world.sales.list.execute(owner, SaleCriteria(), PageRequest())
    assert everyone.totals.count == 3  # sans filtre : inchangé
    mobile = world.sales.list.execute(owner, SaleCriteria(payment_family=MOBILE), PageRequest())
    assert {v.sale.id for v in mobile.items} == {orange.sale.id, mixed.sale.id}
    assert mobile.totals.total == Money(1_430_000)
    modes = {p.mode_id for v in mobile.items for p in v.sale.content.payments}
    assert world.mode(owner, "Orange Money") in modes  # mode réel conservé
    cash_only = world.sales.list.execute(
        owner, SaleCriteria(payment_family=PaymentModeFamily.CASH), PageRequest()
    )
    assert {v.sale.id for v in cash_only.items} == {cash.sale.id, mixed.sale.id}
    other = world.sales.list.execute(
        owner, SaleCriteria(payment_family=PaymentModeFamily.OTHER), PageRequest()
    )
    assert other.items == []


def test_an_unresolved_family_filter_fails_fast() -> None:
    world, _, _, seller, hj = bought()
    sale = world.cash(seller, hj, 700_000).sale
    with pytest.raises(RuntimeError, match="famille"):
        SaleCriteria(payment_family=MOBILE).matches(sale)


@pytest.mark.parametrize(("code", "has_mobile_money"), [("textile", True), ("apparel", False)])
def test_new_shops_get_families_and_textile_gets_mobile_money(
    code: str, has_mobile_money: bool
) -> None:
    world = World()
    opened = open_profile(world, code)
    with world.core.shop_uow_factory(opened.shop_id) as uow:
        modes = {m.name: m.details.family for m in PaymentModeRepository.within(uow).list_all()}
    assert modes["Espèces"] is PaymentModeFamily.CASH
    assert modes["Orange Money"] is MOBILE
    assert modes["MTN Mobile Money"] is MOBILE
    assert modes["Virement"] is PaymentModeFamily.OTHER
    assert ("Mobile Money" in modes) is has_mobile_money


def test_switching_to_textile_adds_mobile_money_with_its_family() -> None:
    world = World()
    opened = world.open_motos()
    world.http.change_profile.execute(world.admin, opened.shop_id, "textile")
    with world.core.shop_uow_factory(opened.shop_id) as uow:
        modes = {m.name: m.details.family for m in PaymentModeRepository.within(uow).list_all()}
    assert modes["Mobile Money"] is MOBILE
    assert len(modes) == 7
