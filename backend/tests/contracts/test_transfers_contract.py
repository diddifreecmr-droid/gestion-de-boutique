"""Contrat des déplacements de stock (Motos v2 M4) : aller-retour du document et de ses lignes
(ordre gardé), réception enregistrée (verrou optimiste), liste du plus récent au plus ancien,
isolation entre boutiques.

Rejoué sur l'adaptateur mémoire, sur SQLite (`tests/infrastructure/sqlalchemy`) et sur
PostgreSQL (`--backend=postgres`)."""

from datetime import timedelta

import pytest

from app.application.stock.ports import TransferRepository
from app.domain.audit.values import Performer
from app.domain.catalog.ids import ArticleId
from app.domain.shared.doc_number import DocNumber, DocType
from app.domain.shared.errors import NotFound, VersionConflict
from app.domain.shared.ids import ShopId, UserId
from app.domain.shared.quantity import Quantity, StockUnit
from app.domain.shops.ids import LocationId
from app.domain.stock.transfer import Transfer, TransferStatus
from tests.contracts.backends import ContractBackend
from tests.contracts.catalog_data import NOW

WHO = Performer(UserId.new(), "owner")
FIELDS = ("number", "from_location_id", "to_location_id", "lines", "created_at", "author_id",
          "note", "status", "received_at", "cancelled_at")  # fmt: skip


def transfer(shop: ShopId, sequence: int, *, seconds: int = 0) -> Transfer:
    return Transfer.create(
        shop_id=shop,
        number=DocNumber(DocType.TRANSFER, sequence),
        from_location_id=LocationId.new(),
        to_location_id=LocationId.new(),
        quantities=[
            (ArticleId.new(), Quantity.of(3, StockUnit.UNIT)),
            (ArticleId.new(), Quantity.of("2.5", StockUnit.METER)),
        ],
        note="camion de Moussa",
        performer=WHO,
        now=NOW + timedelta(seconds=seconds),
    )


def same(left: Transfer, right: Transfer) -> bool:
    return all(getattr(left, name) == getattr(right, name) for name in FIELDS)


def test_round_trip_list_order_and_isolation(
    backend: ContractBackend, shop_a: ShopId, shop_b: ShopId
) -> None:
    first, second = transfer(shop_a, 1), transfer(shop_a, 2, seconds=5)
    with backend.uow(shop_a) as uow:
        for item in (first, second):
            TransferRepository.within(uow).add(item)
        uow.commit()
    with backend.uow(shop_a) as uow:
        repository = TransferRepository.within(uow)
        stored = repository.get(first.id)
        listed = repository.list_all()
    assert same(stored, first)
    assert stored.version == 1
    assert [t.id for t in listed] == [second.id, first.id]
    with backend.uow(shop_b) as uow, pytest.raises(NotFound):
        TransferRepository.within(uow).get(first.id)
    with backend.uow(shop_b) as uow:
        assert TransferRepository.within(uow).list_all() == []


def test_receipt_is_saved_with_its_lines_and_the_version_lock(
    backend: ContractBackend, shop_a: ShopId
) -> None:
    moving = transfer(shop_a, 1)
    with backend.uow(shop_a) as uow:
        TransferRepository.within(uow).add(moving)
        uow.commit()
    hj = moving.lines[0].article_id
    with backend.uow(shop_a) as uow:
        repository = TransferRepository.within(uow)
        stored = repository.get(moving.id)
        stored.receive({hj: Quantity.of(2, StockUnit.UNIT)}, performer=WHO, now=NOW)
        repository.update(stored)
        uow.commit()
    with backend.uow(shop_a) as uow:
        again = TransferRepository.within(uow).get(moving.id)
    assert again.status is TransferStatus.PARTIALLY_RECEIVED
    assert [str(line.received) for line in again.lines] == ["2", "0.0"]
    assert (again.version, again.received_at) == (2, NOW)
    with backend.uow(shop_a) as uow, pytest.raises(VersionConflict):  # noqa: PT012
        TransferRepository.within(uow).update(moving)  # version 1 périmée
        uow.commit()  # mémoire : refus au commit ; SQL : dès l'écriture
