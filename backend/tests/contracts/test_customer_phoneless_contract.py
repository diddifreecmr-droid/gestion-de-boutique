"""Contrat : client **sans numéro** (B11). Aller-retour (téléphone `None`, non désactivé),
deux clients de même nom sans numéro coexistent (aucune unicité), trouvés par le nom ;
`find_by_phone` ne les voit jamais ; un client désactivé reste exclu de la recherche.

Rejoué sur l'adaptateur mémoire, sur SQLite (`tests/infrastructure/sqlalchemy`) et sur
PostgreSQL (`--backend=postgres`).
"""

from app.application.sales.ports import CustomerQuery, CustomerRepository
from app.domain.identity.phone import PhoneNumber
from app.domain.shared.ids import ShopId
from tests.contracts.backends import ContractBackend
from tests.contracts.catalog_data import NOW
from tests.contracts.helpers import run_in_uow
from tests.contracts.sales_data import SELLER, customer


def test_phoneless_customers_round_trip_and_never_collide(
    backend: ContractBackend, shop_a: ShopId
) -> None:
    first, second = customer(shop_a, None, "Awa"), customer(shop_a, None, "Awa")
    withdrawn = customer(shop_a, "690000009", "Awa retirée")
    withdrawn.withdraw(performer=SELLER, now=NOW)

    def add(uow) -> None:  # type: ignore[no-untyped-def]
        customers = CustomerRepository.within(uow)
        for item in (first, second, withdrawn):
            customers.add(item)

    run_in_uow(backend, shop_a, add)
    with backend.uow(shop_a) as uow:
        customers = CustomerRepository.within(uow)
        stored = customers.get(first.id)
        found = {c.id for c in customers.search(CustomerQuery("awa"))}
        by_phone = customers.find_by_phone(PhoneNumber.parse("690000009"))
        again = customers.get(withdrawn.id)
    assert stored.details == first.details
    assert stored.details.phone is None
    assert stored.phone_key is None
    assert not stored.released
    assert found == {first.id, second.id}
    assert by_phone is None
    assert again.released
    assert again.phone_key == "+237690000009"
