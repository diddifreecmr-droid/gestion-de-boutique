"""Adaptateur mémoire du port `SellerQueries` (ventes par vendeur, textile v2 B9) : lit les ventes,
créances et retours de la transaction, sans les suivre. Sémantique décrite dans
`application/reporting/seller_ports.py`, vérifiée par `tests/contracts/test_sellers_contract.py`
(mêmes journées que `memory/reporting.py`, dont les flux `SALE_*` sont repris ici par vendeur).
"""

import copy
from collections import defaultdict
from datetime import date
from typing import Any, cast

from app.application.reporting.ports import FlowKind, MoneyFlow
from app.application.reporting.seller_ports import SellerQueries
from app.domain.receivables.receivable import Receivable
from app.domain.sales.sale import Sale
from app.domain.sales.sale_return import SaleReturn
from app.domain.sales.values import SaleKind
from app.domain.shared.business_day import business_date
from app.domain.shared.ids import UserId
from app.infrastructure.persistence.memory.shop_store import MemoryShopStore

type FlowKey = tuple[date, FlowKind, Any]


class MemorySellerQueries(MemoryShopStore, SellerQueries):
    table = "sales"

    def _all[T](self, table: str, _kind: type[T]) -> list[T]:
        return [cast(T, copy.deepcopy(row.payload)) for row in self._transaction.rows(table)]

    def sellers(self, first_day: date, last_day: date) -> list[UserId]:
        found: set[UserId] = set()
        for sale in self._all("sales", Sale):
            if sale.cancel_flag is not None:
                continue  # signalée annulée : hors chiffres (B3)
            dated = first_day <= sale.content.sold_on <= last_day
            undone = sale.cancellation is not None and (
                first_day <= business_date(sale.cancellation.at) <= last_day
            )
            if dated or undone:
                found.add(sale.seller_id)
        return sorted(found, key=lambda u: str(u.value))

    def money_flows(self, first_day: date, last_day: date, *, seller: UserId) -> list[MoneyFlow]:
        sums: dict[FlowKey, list[int]] = defaultdict(list)

        def add(day: date, kind: FlowKind, mode: object, amount: int) -> None:
            if first_day <= day <= last_day:
                sums[(day, kind, mode)].append(amount)

        mine = [s for s in self._all("sales", Sale) if s.seller_id == seller]
        sold = {s.id for s in mine}
        for sale in mine:
            if sale.cancel_flag is not None:
                continue  # ses paiements ne comptent pas (B3) ; sa créance reste suivie
            paid = FlowKind.SALE_CASH if sale.kind is SaleKind.CASH else FlowKind.SALE_DEPOSIT
            for payment in sale.content.payments:
                add(sale.content.sold_on, paid, payment.mode_id, payment.amount.amount)
                if sale.cancellation is not None:
                    day = business_date(sale.cancellation.at)
                    add(day, FlowKind.SALE_CANCELLED, payment.mode_id, payment.amount.amount)
        for receivable in self._all("receivables", Receivable):
            if receivable.sale_id is None or receivable.sale_id not in sold:
                continue
            for i in receivable.installments:
                add(i.paid_on, FlowKind.INSTALLMENT, i.mode_id, i.amount.amount)
                if i.cancellation is not None:
                    day = business_date(i.cancellation.at)
                    add(day, FlowKind.INSTALLMENT_CANCELLED, i.mode_id, i.amount.amount)
        for r in self._all("sale_returns", SaleReturn):
            if r.sale_id in sold and r.refund is not None:
                add(r.refund.refunded_on, FlowKind.REFUND, r.refund.mode_id, r.refund.amount.amount)
        return [
            MoneyFlow(day=day, kind=kind, mode_id=mode, amount=sum(v), count=len(v))
            for (day, kind, mode), v in sorted(
                sums.items(), key=lambda item: tuple(str(part) for part in item[0])
            )
        ]


MEMORY_SELLER_ADAPTERS = (MemorySellerQueries,)
