"""Adaptateur SQL des versements clients répartis (textile v2, T11/T12).

Une ligne par regroupement (`customer_payment`, gabarit `SqlRepository`) ; les parts sont les
versements des créances (`installment.customer_payment_id`), écrits par le dépôt des créances
dans la même transaction.
"""

from typing import Any

import sqlalchemy as sa

from app.application.receivables.ports import CustomerPaymentRepository
from app.domain.receivables.customer_payment import CustomerPayment
from app.domain.receivables.ids import CustomerPaymentId
from app.domain.sales.ids import CustomerId
from app.domain.shared.ids import ShopId, UserId
from app.domain.shared.money import Money
from app.domain.shops.ids import PaymentModeId
from app.infrastructure.persistence.sqlalchemy import tables_receivables as t
from app.infrastructure.persistence.sqlalchemy.columns import from_db, to_db
from app.infrastructure.persistence.sqlalchemy.shops import SqlListing


class SqlCustomerPaymentRepository(
    SqlListing[CustomerPaymentId, CustomerPayment], CustomerPaymentRepository
):
    table = t.customer_payment

    def _to_columns(self, aggregate: CustomerPayment) -> dict[str, Any]:
        return {
            "customer_id": aggregate.customer_id.value,
            "amount": aggregate.amount.amount,
            "mode_id": aggregate.mode_id.value,
            "paid_on": aggregate.paid_on,
            "reference": aggregate.reference,
            "order_note": aggregate.order_note,
            "collected_by": aggregate.collected_by.value,
            "created_at": to_db(aggregate.created_at),
        }

    def _from_row(self, row: sa.RowMapping) -> CustomerPayment:
        return CustomerPayment(
            id=CustomerPaymentId(row["id"]),
            shop_id=ShopId(row["shop_id"]),
            customer_id=CustomerId(row["customer_id"]),
            amount=Money(int(row["amount"])),
            mode_id=PaymentModeId(row["mode_id"]),
            paid_on=row["paid_on"],
            collected_by=UserId(row["collected_by"]),
            created_at=from_db(row["created_at"]),
            reference=row["reference"],
            order_note=row["order_note"],
            version=int(row["version"]),
        )

    def for_customer(self, customer_id: CustomerId) -> list[CustomerPayment]:
        c = self.table.c
        return self._select_all(
            c.paid_on, c.created_at, c.id, where=c.customer_id == customer_id.value
        )
