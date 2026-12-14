"""B11 — création rapide d'un client avec une vente à crédit : téléphone facultatif (nouvelle-vente
§ 6 ter). Sans numéro : toujours une nouvelle fiche (pas de fusion par le nom) ; un numéro connu
réutilise la fiche (UC-VEN-10) ; un nom manquant reste refusé (fail-fast)."""

import pytest

from app.application.sales.inputs import CustomerInput
from app.application.security.actor import Actor
from app.domain.catalog.article import Article
from app.domain.sales.ids import CustomerId
from app.domain.sales.values import SaleKind
from app.domain.shared.errors import ValidationFailed
from tests.application.sales.support import SalesWorld


def _world() -> tuple[SalesWorld, Actor, Actor, Article]:
    world = SalesWorld()
    owner, _, seller, hj = world.setup()
    world.stock_in(owner, hj, "Garoua", 5)
    return world, owner, seller, world.article(owner, hj)


def _credit(
    world: SalesWorld, seller: Actor, article: Article, customer: CustomerInput
) -> CustomerId | None:
    line = world.line(article, 300_000)
    view, _ = world.record(seller, line, kind=SaleKind.CREDIT, customer=customer, payments=())
    return view.sale.content.customer_id


def test_phoneless_customers_are_never_merged() -> None:
    world, owner, seller, article = _world()
    first = _credit(world, seller, article, CustomerInput(name="Awa"))
    second = _credit(world, seller, article, CustomerInput(name="Awa", phone=""))
    assert first is not None
    assert second not in (None, first)
    found = world.sales.customers.search(owner, "awa")
    assert {c.id for c in found} == {first, second}
    assert all(c.details.phone is None for c in found)


def test_known_phone_reuses_and_missing_name_is_refused() -> None:
    world, _, seller, article = _world()
    first = _credit(world, seller, article, CustomerInput(name="Moussa", phone="690000000"))
    again = _credit(world, seller, article, CustomerInput(name="X", phone="+237 690 00 00 00"))
    assert again == first
    with pytest.raises(ValidationFailed) as refused:
        _credit(world, seller, article, CustomerInput(phone="690000001"))
    assert refused.value.details == {"field": "customer"}


def test_cash_sale_accepts_an_optional_customer() -> None:
    """Nouvelle vente § 5 : le nom du client est facultatif au comptant / Mobile Money."""
    world, owner, seller, article = _world()
    line = world.line(article, 300_000)
    named, _ = world.record(seller, line, customer=CustomerInput(name="Awa"))
    called, _ = world.record(seller, line, customer=CustomerInput(name="Moussa", phone="690000002"))
    anonymous, _ = world.record(seller, line)
    assert named.sale.content.customer_id is not None
    assert called.sale.content.customer_id is not None
    assert anonymous.sale.content.customer_id is None
    found = {c.details.name: c for c in world.sales.customers.search(owner, "")}
    assert found["Awa"].details.phone is None
    assert found["Moussa"].details.phone is not None
