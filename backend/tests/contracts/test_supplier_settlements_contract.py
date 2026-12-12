"""Contrat des règlements fournisseur répartis (textile v2, T18) : aller-retour du regroupement,
ordre par fournisseur (date payée puis enregistrement), isolation entre boutiques, part liée au
regroupement (`supplier_payment.settlement_id`) relue avec l'achat.

Rejoué sur l'adaptateur mémoire, sur SQLite (`tests/infrastructure/sqlalchemy`) et sur
PostgreSQL (`--backend=postgres`)."""

from dataclasses import replace
from datetime import date, timedelta

import pytest

from app.application.purchasing.ports import PurchaseRepository, SupplierSettlementRepository
from app.domain.purchasing.ids import SupplierId, SupplierSettlementId
from app.domain.purchasing.payment_rules import add_payment
from app.domain.purchasing.settlement import SupplierSettlement
from app.domain.shared.errors import NotFound
from app.domain.shared.ids import ShopId
from app.domain.shared.money import Money
from app.domain.shops.ids import PaymentModeId
from tests.contracts.backends import ContractBackend
from tests.contracts.catalog_data import NOW
from tests.contracts.purchasing_data import WHO, payment, purchase

FIELDS = ("supplier_id", "amount", "mode_id", "paid_on", "paid_by", "created_at", "reference",
          "note", "version")  # fmt: skip


def settlement(
    shop: ShopId, supplier: SupplierId, *, on: date = date(2026, 12, 12), seconds: int = 0
) -> SupplierSettlement:
    return SupplierSettlement(
        id=SupplierSettlementId.new(),
        shop_id=shop,
        supplier_id=supplier,
        amount=Money(650_000),
        mode_id=PaymentModeId.new(),
        paid_on=on,
        paid_by=WHO.user_id,
        created_at=NOW + timedelta(seconds=seconds),
        reference="virement 3",
        note="novembre",
    )


def same(left: SupplierSettlement, right: SupplierSettlement) -> bool:
    return all(getattr(left, n) == getattr(right, n) for n in FIELDS)


def test_round_trip_order_and_isolation(
    backend: ContractBackend, shop_a: ShopId, shop_b: ShopId
) -> None:
    supplier, other = SupplierId.new(), SupplierId.new()
    later = settlement(shop_a, supplier, seconds=5)
    earlier_day = settlement(shop_a, supplier, on=date(2026, 12, 1), seconds=9)
    first = settlement(shop_a, supplier)
    elsewhere = settlement(shop_a, other)
    with backend.uow(shop_a) as uow:
        for item in (later, earlier_day, first, elsewhere):
            SupplierSettlementRepository.within(uow).add(item)
        uow.commit()
    with backend.uow(shop_a) as uow:
        repository = SupplierSettlementRepository.within(uow)
        stored = repository.get(first.id)
        assert same(stored, first)
        assert stored.version == 1
        listed = repository.for_supplier(supplier)
    assert [s.id for s in listed] == [earlier_day.id, first.id, later.id]
    with backend.uow(shop_b) as uow, pytest.raises(NotFound):
        SupplierSettlementRepository.within(uow).get(first.id)
    with backend.uow(shop_b) as uow:
        assert SupplierSettlementRepository.within(uow).for_supplier(supplier) == []


def test_payment_keeps_its_link_to_the_settlement(backend: ContractBackend, shop_a: ShopId) -> None:
    supplier = SupplierId.new()
    grouping = settlement(shop_a, supplier)
    bought = purchase(shop_a, 1, supplier_id=supplier)
    linked = replace(payment(650_000), settlement_id=grouping.id)
    alone = payment(1_000)
    add_payment(bought, linked, performer=WHO)
    add_payment(bought, alone, performer=WHO)
    with backend.uow(shop_a) as uow:
        SupplierSettlementRepository.within(uow).add(grouping)
        PurchaseRepository.within(uow).add(bought)
        uow.commit()
    with backend.uow(shop_a) as uow:
        stored = PurchaseRepository.within(uow).get(bought.id)
    assert stored.payments == (linked, alone)
    assert [p.settlement_id for p in stored.payments] == [grouping.id, None]
