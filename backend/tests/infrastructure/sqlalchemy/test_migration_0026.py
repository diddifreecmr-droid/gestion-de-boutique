"""Migration 0026 : table `customer_payment` créée ; `installment.order_note` et
`installment.customer_payment_id` ajoutés nuls pour les versements existants ; retour arrière :
table et colonnes retirées, les versements restent."""

import uuid
from pathlib import Path

import sqlalchemy as sa
from alembic.config import Config

from alembic import command
from tests.contracts.backends.sql import ALEMBIC_INI
from tests.infrastructure.sqlalchemy.conftest import sqlite_engine

BEFORE = "0025_sale_cancel_flag"


def _config(connection: sa.Connection) -> Config:
    config = Config(str(ALEMBIC_INI))
    config.attributes["connection"] = connection
    return config


def _installment(connection: sa.Connection, installment_id: uuid.UUID) -> None:
    connection.execute(
        sa.text(
            "INSERT INTO installment (id, receivable_id, shop_id, position, number, paid_on,"
            " amount, mode_id, reference, nature, status, to_refund, created_by, device_id,"
            " captured_at, received_at) VALUES (:id, :rec, :shop, 0, 'R-000001', '2026-12-01',"
            " 50000, :mode, NULL, 'normal', 'valid', 0, :user, :device,"
            " '2026-12-01 09:00:00', '2026-12-01 09:00:00')"
        ),
        {"id": installment_id.hex, "rec": uuid.uuid4().hex, "shop": uuid.uuid4().hex,
         "mode": uuid.uuid4().hex, "user": uuid.uuid4().hex, "device": uuid.uuid4().hex},
    )  # fmt: skip


def test_existing_installments_get_null_links_and_downgrade_removes_everything(
    tmp_path: Path,
) -> None:
    engine = sqlite_engine(str(tmp_path / "customer_payment.db"))
    installment_id = uuid.uuid4()
    with engine.begin() as connection:
        command.upgrade(_config(connection), BEFORE)
        assert not sa.inspect(connection).has_table("customer_payment")
        _installment(connection, installment_id)
    with engine.begin() as connection:
        command.upgrade(_config(connection), "head")
        row = connection.execute(
            sa.text(
                "SELECT amount, order_note, customer_payment_id FROM installment WHERE id = :i"
            ),
            {"i": installment_id.hex},
        ).one()
        inspector = sa.inspect(connection)
        payment_columns = {c["name"] for c in inspector.get_columns("customer_payment")}
        indexes = {i["name"] for i in inspector.get_indexes("customer_payment")}
    assert tuple(row) == (50000, None, None)
    assert payment_columns == {
        "id", "shop_id", "version", "customer_id", "amount", "mode_id", "paid_on",
        "reference", "order_note", "collected_by", "created_at",
    }  # fmt: skip
    assert "customer_payment_shop_customer_idx" in indexes
    with engine.begin() as connection:
        command.downgrade(_config(connection), BEFORE)
        inspector = sa.inspect(connection)
        columns = {c["name"] for c in inspector.get_columns("installment")}
        has_table = inspector.has_table("customer_payment")
        kept = connection.execute(sa.text("SELECT amount FROM installment")).scalar_one()
    assert not {"order_note", "customer_payment_id"} & columns
    assert not has_table
    assert kept == 50000
    engine.dispose()
