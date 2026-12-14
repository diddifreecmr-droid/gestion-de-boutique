"""Migration 0028 (B11) : `customer.phone` nullable, `released` recopié de `phone_key IS NULL`
(client désactivé par l'annulation de son import) ; l'unicité `customer_phone` reste ; retour
arrière refusé tant qu'un client est sans numéro, sinon `released` retiré."""

import uuid
from pathlib import Path

import pytest
import sqlalchemy as sa
from alembic.config import Config

from alembic import command
from tests.contracts.backends.sql import ALEMBIC_INI
from tests.infrastructure.sqlalchemy.conftest import sqlite_engine

BEFORE = "0027_supplier_payment"


def _config(connection: sa.Connection) -> Config:
    config = Config(str(ALEMBIC_INI))
    config.attributes["connection"] = connection
    return config


def _customer(connection: sa.Connection, phone: str | None, key: str | None) -> str:
    customer_id = uuid.uuid4().hex
    connection.execute(
        sa.text(
            "INSERT INTO customer (id, shop_id, version, name, phone, phone_key, kind, search_key,"
            " sort_key, created_by, created_at) VALUES (:id, :shop, 1, 'Ali', :phone, :key,"
            " 'individual', 'ali', 'ali', :by, '2026-12-01 09:00:00')"
        ),
        {"id": customer_id, "shop": uuid.uuid4().hex, "by": uuid.uuid4().hex,
         "phone": phone, "key": key},
    )  # fmt: skip
    return customer_id


def _released(connection: sa.Connection, customer_id: str) -> bool:
    found = connection.execute(
        sa.text("SELECT released FROM customer WHERE id = :i"), {"i": customer_id}
    ).scalar_one()
    return bool(found)


def test_released_is_copied_phone_becomes_optional_and_downgrade_guards(tmp_path: Path) -> None:
    engine = sqlite_engine(str(tmp_path / "customer_phone.db"))
    with engine.begin() as connection:
        command.upgrade(_config(connection), BEFORE)
        active = _customer(connection, "+237690000001", "+237690000001")
        withdrawn = _customer(connection, "+237690000002", None)
    with engine.begin() as connection:
        command.upgrade(_config(connection), "head")
        states = (_released(connection, active), _released(connection, withdrawn))
        inspector = sa.inspect(connection)
        phone = {c["name"]: c for c in inspector.get_columns("customer")}["phone"]
        uniques = {
            u["name"]: u["column_names"] for u in inspector.get_unique_constraints("customer")
        }
        phoneless = _customer(connection, None, None)
    assert states == (False, True)
    assert phone["nullable"] is True
    assert uniques["customer_phone"] == ["shop_id", "phone_key"]
    with engine.begin() as connection, pytest.raises(RuntimeError, match="0028 impossible"):
        command.downgrade(_config(connection), BEFORE)
    with engine.begin() as connection:
        connection.execute(sa.text("DELETE FROM customer WHERE id = :i"), {"i": phoneless})
        command.downgrade(_config(connection), BEFORE)
        columns = {c["name"] for c in sa.inspect(connection).get_columns("customer")}
        kept = connection.execute(sa.text("SELECT COUNT(*) FROM customer")).scalar_one()
    assert "released" not in columns
    assert kept == 2
    engine.dispose()
