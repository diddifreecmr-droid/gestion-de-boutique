"""Adaptateur SQL du port `SellerQueries` (ventes par vendeur, textile v2 B9).

- `sellers` : vendeurs distincts des ventes non signalées (`sale_scope`) datées de la période
  (index `sale (shop_id, sold_on)`) ou annulées pendant la période (`sale (shop_id,
  cancelled_at)`) ;
- `money_flows(seller=…)` : `reporting_money.money_flows` avec la portée vendeur.
SQL portable (PostgreSQL et SQLite).
"""

from datetime import date

import sqlalchemy as sa

from app.application.reporting.ports import MoneyFlow
from app.application.reporting.seller_ports import SellerQueries
from app.domain.shared.ids import UserId
from app.infrastructure.persistence.sqlalchemy import reporting_money as money
from app.infrastructure.persistence.sqlalchemy import tables_sales as t
from app.infrastructure.persistence.sqlalchemy.reporting_sales import (
    S,
    cancelled_window,
    sale_scope,
)
from app.infrastructure.persistence.sqlalchemy.shop_store import SqlShopStore


class SqlSellerQueries(SqlShopStore, SellerQueries):
    table = t.sale

    def sellers(self, first_day: date, last_day: date) -> list[UserId]:
        dated = sa.and_(S.sold_on >= first_day, S.sold_on <= last_day)
        cancelled = sa.and_(*cancelled_window(first_day, last_day))
        statement = (
            sa.select(S.seller_id)
            .where(*sale_scope(self.shop_id, None), sa.or_(dated, cancelled))
            .distinct()
        )
        rows = self._transaction.fetch_all(statement)
        return sorted((UserId(row["seller_id"]) for row in rows), key=lambda u: str(u.value))

    def money_flows(self, first_day: date, last_day: date, *, seller: UserId) -> list[MoneyFlow]:
        return money.money_flows(self._transaction, self.shop_id, first_day, last_day, seller)


SQL_SELLER_ADAPTERS = (SqlSellerQueries,)
"""Adaptateur SQL des ventes par vendeur, à inscrire dans `SQL_REPOSITORIES`."""
