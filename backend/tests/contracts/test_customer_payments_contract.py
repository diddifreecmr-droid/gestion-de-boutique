"""Contrat des versements clients répartis (textile v2) : aller-retour du regroupement, ordre
par client (date puis enregistrement), isolation entre boutiques, part liée au regroupement
(`installment.customer_payment_id`, `order_note`) relue avec la créance.

Rejoué sur l'adaptateur mémoire, sur SQLite (`tests/infrastructure/sqlalchemy`) et sur
PostgreSQL (`--backend=postgres`)."""

from datetime import date, timedelta

import pytest

from app.application.receivables.ports import CustomerPaymentRepository, ReceivableRepository
from app.domain.receivables.customer_payment import CustomerPayment
from app.domain.receivables.ids import CustomerPaymentId
from app.domain.sales.ids import CustomerId
from app.domain.shared.errors import NotFound
from app.domain.shared.ids import ShopId
from app.domain.shared.money import Money
from app.domain.shops.ids import PaymentModeId
from tests.contracts.backends import ContractBackend
from tests.contracts.catalog_data import NOW
from tests.contracts.receivables_data import OWNER, installment, receivable
from tests.contracts.sales_data import SELLER

FIELDS = ("customer_id", "amount", "mode_id", "paid_on", "collected_by", "created_at",
          "reference", "order_note", "version")  # fmt: skip


def payment(
    shop: ShopId, customer: CustomerId, *, on: date = date(2026, 12, 12), seconds: int = 0
) -> CustomerPayment:
    return CustomerPayment(
        id=CustomerPaymentId.new(),
        shop_id=shop,
        customer_id=customer,
        amount=Money(120_000),
        mode_id=PaymentModeId.new(),
        paid_on=on,
        collected_by=SELLER.user_id,
        created_at=NOW + timedelta(seconds=seconds),
        reference="OM-7",
        order_note="V-000124",
    )


def same(left: CustomerPayment, right: CustomerPayment) -> bool:
    return all(getattr(left, n) == getattr(right, n) for n in FIELDS)


def test_round_trip_order_and_isolation(
    backend: ContractBackend, shop_a: ShopId, shop_b: ShopId
) -> None:
    customer, other = CustomerId.new(), CustomerId.new()
    later = payment(shop_a, customer, seconds=5)
    earlier_day = payment(shop_a, customer, on=date(2026, 12, 1), seconds=9)
    first = payment(shop_a, customer)
    elsewhere = payment(shop_a, other)
    with backend.uow(shop_a) as uow:
        for item in (later, earlier_day, first, elsewhere):
            CustomerPaymentRepository.within(uow).add(item)
        uow.commit()
    with backend.uow(shop_a) as uow:
        repository = CustomerPaymentRepository.within(uow)
        stored = repository.get(first.id)
        assert same(stored, first)
        assert stored.version == 1
        listed = repository.for_customer(customer)
    assert [p.id for p in listed] == [earlier_day.id, first.id, later.id]
    with backend.uow(shop_b) as uow, pytest.raises(NotFound):
        CustomerPaymentRepository.within(uow).get(first.id)
    with backend.uow(shop_b) as uow:
        assert CustomerPaymentRepository.within(uow).for_customer(customer) == []


def test_installment_keeps_its_link_to_the_grouping(
    backend: ContractBackend, shop_a: ShopId
) -> None:
    customer = CustomerId.new()
    grouping = payment(shop_a, customer)
    credit = receivable(shop_a, customer_id=customer)
    part = installment(1, 120_000)
    linked = type(part)(
        **{f: getattr(part, f) for f in ("id", "number", "paid_on", "amount", "mode_id",
                                         "capture", "reference")},
        order_note=grouping.order_note,
        customer_payment_id=grouping.id,
    )  # fmt: skip
    credit.record_installment(linked, performer=OWNER)
    with backend.uow(shop_a) as uow:
        CustomerPaymentRepository.within(uow).add(grouping)
        ReceivableRepository.within(uow).add(credit)
        uow.commit()
    with backend.uow(shop_a) as uow:
        stored = ReceivableRepository.within(uow).get(credit.id)
    [again] = stored.installments
    assert (again.customer_payment_id, again.order_note) == (grouping.id, "V-000124")
    assert again == linked
