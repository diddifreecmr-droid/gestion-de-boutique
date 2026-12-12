"""Adaptateur SQL des règlements fournisseur répartis (Textile v2, T18).

Une ligne par regroupement (`supplier_settlement`, gabarit `SqlRepository`) ; les parts sont
les paiements des achats (`supplier_payment.settlement_id`), réécrits avec chaque achat touché
dans la même transaction (`purchasing_rows.py`).
"""

from typing import Any

import sqlalchemy as sa

from app.application.purchasing.ports import SupplierSettlementRepository
from app.domain.purchasing.ids import SupplierId, SupplierSettlementId
from app.domain.purchasing.settlement import SupplierSettlement
from app.domain.shared.ids import ShopId, UserId
from app.domain.shared.money import Money
from app.domain.shops.ids import PaymentModeId
from app.infrastructure.persistence.sqlalchemy import tables_purchasing as t
from app.infrastructure.persistence.sqlalchemy.columns import from_db, to_db
from app.infrastructure.persistence.sqlalchemy.shops import SqlListing


class SqlSupplierSettlementRepository(
    SqlListing[SupplierSettlementId, SupplierSettlement], SupplierSettlementRepository
):
    table = t.supplier_settlement

    def _to_columns(self, aggregate: SupplierSettlement) -> dict[str, Any]:
        return {
            "supplier_id": aggregate.supplier_id.value,
            "amount": aggregate.amount.amount,
            "mode_id": aggregate.mode_id.value,
            "paid_on": aggregate.paid_on,
            "reference": aggregate.reference,
            "note": aggregate.note,
            "paid_by": aggregate.paid_by.value,
            "created_at": to_db(aggregate.created_at),
        }

    def _from_row(self, row: sa.RowMapping) -> SupplierSettlement:
        return SupplierSettlement(
            id=SupplierSettlementId(row["id"]),
            shop_id=ShopId(row["shop_id"]),
            supplier_id=SupplierId(row["supplier_id"]),
            amount=Money(int(row["amount"])),
            mode_id=PaymentModeId(row["mode_id"]),
            paid_on=row["paid_on"],
            paid_by=UserId(row["paid_by"]),
            created_at=from_db(row["created_at"]),
            reference=row["reference"],
            note=row["note"],
            version=int(row["version"]),
        )

    def for_supplier(self, supplier_id: SupplierId) -> list[SupplierSettlement]:
        c = self.table.c
        return self._select_all(
            c.paid_on, c.created_at, c.id, where=c.supplier_id == supplier_id.value
        )
