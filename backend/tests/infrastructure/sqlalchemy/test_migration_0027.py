"""Migration 0027 : table `supplier_settlement` créée ; `supplier_payment.settlement_id` ajouté
nul pour les paiements existants ; retour arrière : table et colonne retirées, les paiements
restent."""

import uuid
from pathlib import Path

import sqlalchemy as sa
from alembic.config import Config

from alembic import command
from tests.contracts.backends.sql import ALEMBIC_INI
from tests.infrastructure.sqlalchemy.conftest import sqlite_engine

BEFORE = "0026_customer_payment"


def _config(connection: sa.Connection) -> Config:
    config = Config(str(ALEMBIC_INI))
    config.attributes["connection"] = connection
    return config


def _payment(connection: sa.Connection, payment_id: uuid.UUID) -> None:
    connection.execute(
        sa.text(
            "INSERT INTO supplier_payment (id, purchase_id, shop_id, position, paid_on, amount,"
            " mode_id, reference, recorded_at, recorded_by) VALUES (:id, :purchase, :shop, 0,"
            " '2026-11-10', 300000, :mode, 'OM-77', '2026-11-10 09:00:00', :user)"
        ),
        {"id": payment_id.hex, "purchase": uuid.uuid4().hex, "shop": uuid.uuid4().hex,
         "mode": uuid.uuid4().hex, "user": uuid.uuid4().hex},
    )  # fmt: skip


def test_existing_payments_get_a_null_link_and_downgrade_removes_everything(
    tmp_path: Path,
) -> None:
    engine = sqlite_engine(str(tmp_path / "supplier_settlement.db"))
    payment_id = uuid.uuid4()
    with engine.begin() as connection:
        command.upgrade(_config(connection), BEFORE)
        assert not sa.inspect(connection).has_table("supplier_settlement")
        _payment(connection, payment_id)
    with engine.begin() as connection:
        command.upgrade(_config(connection), "head")
        row = connection.execute(
            sa.text("SELECT amount, settlement_id FROM supplier_payment WHERE id = :i"),
            {"i": payment_id.hex},
        ).one()
        inspector = sa.inspect(connection)
        columns = {c["name"] for c in inspector.get_columns("supplier_settlement")}
        indexes = {i["name"] for i in inspector.get_indexes("supplier_settlement")}
    assert tuple(row) == (300000, None)
    assert columns == {
        "id", "shop_id", "version", "supplier_id", "amount", "mode_id", "paid_on",
        "reference", "note", "paid_by", "created_at",
    }  # fmt: skip
    assert "supplier_settlement_shop_supplier_idx" in indexes
    with engine.begin() as connection:
        command.downgrade(_config(connection), BEFORE)
        inspector = sa.inspect(connection)
        payment_columns = {c["name"] for c in inspector.get_columns("supplier_payment")}
        has_table = inspector.has_table("supplier_settlement")
        kept = connection.execute(sa.text("SELECT amount FROM supplier_payment")).scalar_one()
    assert "settlement_id" not in payment_columns
    assert not has_table
    assert kept == 300000
    engine.dispose()
