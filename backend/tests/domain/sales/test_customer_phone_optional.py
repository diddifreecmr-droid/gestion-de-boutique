"""B11 : téléphone du client facultatif dans le domaine ; nom toujours obligatoire ; sans numéro,
aucune unicité occupée et recherche par le nom seul ; un mauvais type est refusé (fail-fast)."""

import pytest

from app.domain.audit.values import Performer
from app.domain.identity.phone import PhoneNumber
from app.domain.sales.customer import Customer, CustomerDetails
from app.domain.sales.events import CustomerChanged
from app.domain.shared.errors import DomainError
from app.domain.shared.ids import DeviceId, ShopId, UserId
from tests.contracts.catalog_data import NOW

SELLER = Performer(UserId.new(), "seller", DeviceId.new())


def _customer(phone: PhoneNumber | None) -> Customer:
    details = CustomerDetails(name="Awa Ngono", phone=phone)
    return Customer.create(ShopId.new(), details, performer=SELLER, now=NOW)


def test_customer_without_phone_occupies_no_unique_phone() -> None:
    customer = _customer(None)
    assert customer.details.phone is None
    assert (customer.phone_key, customer.unique_phone) == (None, None)
    assert customer.search_key == "awa ngono"
    assert customer.details.scalars()["phone"] is None


def test_customer_with_phone_keeps_e164_and_search_digits() -> None:
    customer = _customer(PhoneNumber.parse("690 00 00 00"))
    assert customer.unique_phone == "+237690000000"
    assert customer.search_key == "awa ngono 237690000000"
    customer.withdraw(performer=SELLER, now=NOW)
    assert customer.phone_key == "+237690000000"
    assert customer.released
    assert customer.unique_phone is None


def test_adding_a_phone_later_is_journaled() -> None:
    customer = _customer(None)
    with_phone = CustomerDetails(name="Awa Ngono", phone=PhoneNumber.parse("690000001"))
    assert customer.change(with_phone, performer=SELLER, now=NOW)
    changed = customer.events.pull()[-1]
    assert isinstance(changed, CustomerChanged)
    assert [(c.field, c.before, c.after) for c in changed.changes] == [
        ("phone", None, "+237690000001")
    ]


def test_name_required_and_phone_type_checked() -> None:
    with pytest.raises(DomainError):
        CustomerDetails(name="  ", phone=None)
    with pytest.raises(TypeError):
        CustomerDetails(name="Awa", phone="+237690000000")  # type: ignore[arg-type]
