"""Contrat du port `SellerQueries` (ventes par vendeur, textile v2 B9) : vendeurs de la période
(ventes datées ou annulées pendant la période, signalées exclues), mouvements d'argent restreints
aux ventes d'un vendeur (paiements, annulations au jour de Douala, versements des créances nées de
ses ventes seulement, remboursements), isolation des boutiques. Rejoué sur la mémoire, SQLite et
PostgreSQL (`--backend=postgres`).
"""

from app.application.receivables.ports import ReceivableRepository
from app.application.reporting.ports import FlowKind, MoneyFlow
from app.application.reporting.seller_ports import SellerQueries
from app.application.sales.ports import SaleRepository
from app.application.sales.return_ports import SaleReturnRepository
from app.domain.purchasing.values import Capture
from app.domain.receivables.ids import InstallmentId, receivable_id_for_sale
from app.domain.receivables.installment import Installment
from app.domain.receivables.receivable import Receivable
from app.domain.receivables.values import ReceivableOrigin
from app.domain.sales.cancel_flag import flag_cancelled
from app.domain.sales.sale import Sale
from app.domain.shared.doc_number import DocNumber, DocType
from app.domain.shared.ids import ShopId
from app.domain.shared.money import Money
from tests.contracts.backends import ContractBackend
from tests.contracts.helpers import run_in_uow
from tests.contracts.reporting_data import (
    AFTER,
    BEFORE,
    CASH,
    MTN,
    OTHER_SELLER,
    D,
    at,
    line,
    sale_of,
    sales_book,
)
from tests.contracts.sales_data import DEVICE, SELLER


def _credit_of(s2: Sale) -> Receivable:
    """Créance née de la vente à crédit s2 (OTHER_SELLER) : 700 000 - acompte 200 000."""
    if s2.content.customer_id is None:
        msg = "s2 doit être une vente à crédit"
        raise RuntimeError(msg)
    receivable = Receivable(
        id=receivable_id_for_sale(s2.id),
        shop_id=s2.shop_id,
        customer_id=s2.content.customer_id,
        origin=ReceivableOrigin.SALE,
        opened_on=D,
        initial_amount=Money(500_000),
        recorded_at=at(10, 9),
        sale_id=s2.id,
        sale_number=str(s2.number),
        sale_total=Money(700_000),
        paid_at_sale=Money(200_000),
        responsible_seller_id=OTHER_SELLER,
    )
    paid = Installment(
        id=InstallmentId.new(),
        number=DocNumber(DocType.RECEIPT, 7),
        paid_on=D,
        amount=Money(150_000),
        mode_id=CASH,
        capture=Capture(SELLER.user_id, DEVICE, at(10, 11), at(10, 11)),
    )
    receivable.record_installment(paid, performer=SELLER)
    return receivable


def _store(backend: ContractBackend, shop_id: ShopId) -> None:
    book = sales_book(shop_id)
    flagged = sale_of(shop_id, 5, D, (line(640_000),), (CASH, 640_000), seller=OTHER_SELLER)
    flag_cancelled(flagged, reason="client parti", performer=SELLER, now=at(10, 15))

    def add(uow) -> None:  # type: ignore[no-untyped-def]
        for sale in [*book.sales, flagged]:
            SaleRepository.within(uow).add(sale)
        SaleReturnRepository.within(uow).add(book.returned)
        for receivable in [*book.receivables, _credit_of(book.sales[1])]:
            ReceivableRepository.within(uow).add(receivable)

    run_in_uow(backend, shop_id, add)


def test_sellers_of_the_period_sold_or_cancelled_flagged_excluded(
    backend: ContractBackend, shop_a: ShopId, shop_b: ShopId
) -> None:
    _store(backend, shop_a)
    both = sorted({SELLER.user_id, OTHER_SELLER}, key=lambda u: str(u.value))
    with backend.uow(shop_a) as uow:
        q = SellerQueries.within(uow)
        assert q.sellers(D, D) == both  # s1, s4 et s3 annulée le D ; s2 (s5 signalée : rien)
        assert q.sellers(BEFORE, BEFORE) == [SELLER.user_id]  # s3 datée de la veille
        assert q.sellers(AFTER, AFTER) == [SELLER.user_id]  # s4 annulée le lendemain (23:30Z)
        assert q.sellers(AFTER.replace(day=20), AFTER.replace(day=25)) == []
    with backend.uow(shop_b) as uow:
        assert SellerQueries.within(uow).sellers(BEFORE, AFTER) == []


def test_money_flows_of_one_seller(
    backend: ContractBackend, shop_a: ShopId, shop_b: ShopId
) -> None:
    _store(backend, shop_a)
    with backend.uow(shop_a) as uow:
        q = SellerQueries.within(uow)
        mine = q.money_flows(BEFORE, AFTER, seller=SELLER.user_id)
        assert mine == [
            MoneyFlow(day=BEFORE, kind=FlowKind.SALE_DEPOSIT, mode_id=MTN, amount=90_000, count=1),
            MoneyFlow(day=D, kind=FlowKind.REFUND, mode_id=CASH, amount=780_000, count=1),
            MoneyFlow(day=D, kind=FlowKind.SALE_CANCELLED, mode_id=MTN, amount=90_000, count=1),
            MoneyFlow(day=D, kind=FlowKind.SALE_CASH, mode_id=CASH, amount=1_480_000, count=2),
            MoneyFlow(day=AFTER, kind=FlowKind.SALE_CANCELLED, mode_id=CASH, amount=600_000,
                      count=1),
        ]  # fmt: skip
        # la créance du cahier (responsable SELLER, sans vente) n'entre pas : pas de versement
        other = q.money_flows(BEFORE, AFTER, seller=OTHER_SELLER)
        assert other == [
            MoneyFlow(day=D, kind=FlowKind.INSTALLMENT, mode_id=CASH, amount=150_000, count=1),
            MoneyFlow(day=D, kind=FlowKind.SALE_DEPOSIT, mode_id=MTN, amount=200_000, count=1),
        ]  # s5 signalée : son paiement de 640 000 ne compte pas (B3)
        assert q.money_flows(D, D, seller=SELLER.user_id) == mine[1:4]
    with backend.uow(shop_b) as uow:
        assert SellerQueries.within(uow).money_flows(BEFORE, AFTER, seller=SELLER.user_id) == []
