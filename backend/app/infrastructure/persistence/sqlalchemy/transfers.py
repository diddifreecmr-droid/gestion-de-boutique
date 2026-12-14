"""Adaptateur SQL des déplacements de stock (Motos v2 M4).

Le document `stock_transfer` suit le gabarit `SqlRepository` (verrou optimiste), puis ses
`stock_transfer_line` sont réécrites dans la même transaction (comme l'inventaire).
"""

from typing import Any

import sqlalchemy as sa

from app.application.stock.ports import TransferRepository
from app.domain.catalog.ids import ArticleId
from app.domain.shared.doc_number import DocNumber
from app.domain.shared.ids import ShopId, UserId
from app.domain.shared.quantity import StockUnit
from app.domain.shops.ids import LocationId
from app.domain.stock.ids import TransferId
from app.domain.stock.transfer import Transfer, TransferStatus
from app.domain.stock.transfer_line import TransferLine
from app.infrastructure.persistence.sqlalchemy import tables_transfers as t
from app.infrastructure.persistence.sqlalchemy.columns import from_db, from_db_optional, to_db
from app.infrastructure.persistence.sqlalchemy.shops import SqlListing
from app.infrastructure.persistence.sqlalchemy.stock import quantity


class SqlTransferRepository(SqlListing[TransferId, Transfer], TransferRepository):
    table = t.stock_transfer

    def _to_columns(self, aggregate: Transfer) -> dict[str, Any]:
        received, cancelled = aggregate.received_at, aggregate.cancelled_at
        return {
            "number": str(aggregate.number),
            "from_location_id": aggregate.from_location_id.value,
            "to_location_id": aggregate.to_location_id.value,
            "status": aggregate.status.value,
            "note": aggregate.note,
            "author_id": aggregate.author_id.value,
            "created_at": to_db(aggregate.created_at),
            "received_at": None if received is None else to_db(received),
            "cancelled_at": None if cancelled is None else to_db(cancelled),
        }

    def _from_row(self, row: sa.RowMapping) -> Transfer:
        lines = t.stock_transfer_line
        statement = (
            sa.select(lines)
            .where(lines.c.transfer_id == row["id"], lines.c.shop_id == self.shop_id.value)
            .order_by(lines.c.position)
        )
        read = []
        for line in self._transaction.fetch_all(statement):
            unit = StockUnit(line["unit"])
            read.append(
                TransferLine(
                    article_id=ArticleId(line["article_id"]),
                    unit=unit,
                    sent=quantity(line["sent"], unit),
                    received=quantity(line["received"], unit),
                )
            )
        return Transfer(
            id=TransferId(row["id"]),
            shop_id=ShopId(row["shop_id"]),
            number=DocNumber.parse(row["number"]),
            from_location_id=LocationId(row["from_location_id"]),
            to_location_id=LocationId(row["to_location_id"]),
            lines=tuple(read),
            created_at=from_db(row["created_at"]),
            author_id=UserId(row["author_id"]),
            note=row["note"],
            status=TransferStatus(row["status"]),
            received_at=from_db_optional(row["received_at"]),
            cancelled_at=from_db_optional(row["cancelled_at"]),
            version=int(row["version"]),
        )

    def _insert(self, aggregate: Transfer) -> None:
        super()._insert(aggregate)
        self._write_lines(aggregate)

    def _save(self, aggregate: Transfer, *, expected_version: int) -> None:
        super()._save(aggregate, expected_version=expected_version)
        lines = t.stock_transfer_line
        self._transaction.write(
            sa.delete(lines).where(
                lines.c.transfer_id == aggregate.id.value, lines.c.shop_id == self.shop_id.value
            )
        )
        self._write_lines(aggregate)

    def _write_lines(self, aggregate: Transfer) -> None:
        rows = [
            {
                "transfer_id": aggregate.id.value,
                "article_id": line.article_id.value,
                "shop_id": aggregate.shop_id.value,
                "position": position,
                "unit": line.unit.value,
                "sent": line.sent.value,
                "received": line.received.value,
            }
            for position, line in enumerate(aggregate.lines)
        ]
        self._transaction.write(sa.insert(t.stock_transfer_line).values(rows))

    def list_all(self) -> list[Transfer]:
        c = self.table.c
        return self._select_all(c.created_at.desc(), c.id.desc())
