"""Ligne `sale_cancel_flag` ↔ `CancelFlag` du domaine (textile v2, B3).

Lue et réécrite **avec** la vente par `SqlSaleRepository`, filtrée sur la boutique, comme les
autres enfants (`sales_rows.py`) : la vente reste la seule vérité.
"""

from uuid import UUID

import sqlalchemy as sa

from app.domain.sales.sale import Sale
from app.domain.sales.values import CancelFlag
from app.domain.shared.ids import UserId
from app.infrastructure.persistence.sqlalchemy import tables_sales_flags as tf
from app.infrastructure.persistence.sqlalchemy.columns import from_db, to_db
from app.infrastructure.persistence.sqlalchemy.transaction import SqlTransaction

F = tf.sale_cancel_flag


def read_flag(transaction: SqlTransaction, shop_id: UUID, sale_id: UUID) -> CancelFlag | None:
    statement = sa.select(F).where(F.c.sale_id == sale_id, F.c.shop_id == shop_id)
    row = transaction.fetch_one(statement)
    if row is None:
        return None
    return CancelFlag(
        at=from_db(row["flagged_at"]), by=UserId(row["flagged_by"]), reason=row["reason"]
    )


def write_flag(transaction: SqlTransaction, sale: Sale, *, replace: bool) -> None:
    if replace:
        transaction.write(
            sa.delete(F).where(F.c.sale_id == sale.id.value, F.c.shop_id == sale.shop_id.value)
        )
    flag = sale.cancel_flag
    if flag is None:
        return
    transaction.write(
        sa.insert(F).values(
            sale_id=sale.id.value,
            shop_id=sale.shop_id.value,
            flagged_by=flag.by.value,
            flagged_at=to_db(flag.at),
            reason=flag.reason,
        )
    )
