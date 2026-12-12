"""Contrat B3 (signalement d'annulation) sur les ports de ventes et de rapports : le `cancel_flag`
fait l'aller-retour avec la vente ; une vente signalée sort de `sales_by_day`, `cancelled_by_day`,
`returns_by_day`, des flux `SALE_*` et des marges ; `flagged_by_day` la compte à part.
Rejoué sur la mémoire, SQLite (`tests/infrastructure/sqlalchemy`) et PostgreSQL."""

from app.application.reporting.margin_ports import MarginQueries
from app.application.reporting.ports import DashboardQueries, FlowKind, SalesDay
from app.application.sales.ports import SaleRepository
from app.application.sales.return_ports import SaleReturnRepository
from app.domain.sales.cancel_flag import flag_cancelled
from app.domain.sales.values import CancelFlag
from app.domain.shared.ids import ShopId
from tests.contracts.backends import ContractBackend
from tests.contracts.helpers import run_in_uow
from tests.contracts.reporting_data import AFTER, BEFORE, OTHER_SELLER, D, at, sales_book
from tests.contracts.sales_data import SELLER, same


def _store_flagged(backend: ContractBackend, shop_id: ShopId) -> None:
    """Carnet de `reporting_data` où s1 (vendeur, retour) et s3 (annulée) sont signalées."""
    book = sales_book(shop_id)
    s1, s3 = book.sales[0], book.sales[2]
    flag_cancelled(s1, reason="client parti", performer=SELLER, now=at(10, 15))
    s3.cancel_flag = CancelFlag(at=at(10, 16), by=SELLER.user_id)  # annulée puis signalée (SQL)

    def add(uow) -> None:  # type: ignore[no-untyped-def]
        for sale in book.sales:
            SaleRepository.within(uow).add(sale)
        SaleReturnRepository.within(uow).add(book.returned)

    run_in_uow(backend, shop_id, add)


def test_flag_round_trip_with_the_sale(backend: ContractBackend, shop_a: ShopId) -> None:
    book = sales_book(shop_a)
    sold = book.sales[1]
    run_in_uow(backend, shop_a, lambda uow: SaleRepository.within(uow).add(sold))
    with backend.uow(shop_a) as uow:
        stored = SaleRepository.within(uow).get(sold.id)
        assert stored.cancel_flag is None
        flag_cancelled(stored, reason=None, performer=SELLER, now=at(10, 15))
        SaleRepository.within(uow).update(stored)
        uow.commit()
    with backend.uow(shop_a) as uow:
        again = SaleRepository.within(uow).get(sold.id)
        listed = SaleRepository.within(uow).list_between(D, D, seller=OTHER_SELLER)
    assert same(again, stored)
    assert again.cancel_flag == CancelFlag(at=at(10, 15), by=SELLER.user_id, reason=None)
    assert [s.id for s in listed] == [sold.id]  # toujours listée, avec son signalement


def test_flagged_sales_leave_every_dashboard_sum(
    backend: ContractBackend, shop_a: ShopId, shop_b: ShopId
) -> None:
    _store_flagged(backend, shop_a)
    with backend.uow(shop_a) as uow:
        q = DashboardQueries.within(uow)
        assert q.sales_by_day(BEFORE, AFTER) == [
            SalesDay(day=D, count=2, total=1_300_000, margin=200_000, margin_wac=240_000)
        ]  # s2 (autre vendeur) et s4 (annulée) ; s1 et s3 signalées : absentes
        assert q.sales_by_day(D, D, seller=SELLER.user_id) == [
            SalesDay(day=D, count=1, total=600_000, margin=50_000, margin_wac=70_000)
        ]
        assert q.cancelled_by_day(BEFORE, AFTER) == [
            SalesDay(day=AFTER, count=1, total=600_000, margin=50_000, margin_wac=70_000)
        ]  # l'annulation de s3 (signalée) n'est plus déduite : rien n'est compté deux fois
        assert q.returns_by_day(BEFORE, AFTER) == []  # le retour de s1 suit sa vente
        kinds = {(f.day, f.kind, f.amount) for f in q.money_flows(BEFORE, AFTER)}
        assert (D, FlowKind.SALE_CASH, 880_000) not in kinds  # paiement de s1
        assert all(k is not FlowKind.SALE_CANCELLED or a != 90_000 for _, k, a in kinds)
        assert (D, FlowKind.SALE_CASH, 600_000) in kinds
        assert q.flagged_by_day(BEFORE, AFTER) == [
            SalesDay(day=BEFORE, count=1, total=790_000),
            SalesDay(day=D, count=1, total=880_000),
        ]
        assert q.flagged_by_day(D, D, seller=OTHER_SELLER) == []
        margins = MarginQueries.within(uow).sold_by_article(BEFORE, AFTER)
        assert sorted(r.revenue for r in margins) == [700_000]  # s1 signalée : hors marges
    with backend.uow(shop_b) as uow:
        assert DashboardQueries.within(uow).flagged_by_day(BEFORE, AFTER) == []
