"""Migration `0028_customer_optional_phone` (B11) sur PostgreSQL : `customer.phone` nullable,
`released` recopié de `phone_key IS NULL` ; retour arrière puis remontée ; retour arrière
**refusé** dès qu'un client n'a pas de numéro."""

import importlib.util
from pathlib import Path
from types import ModuleType
from uuid import UUID, uuid4

import pytest
import sqlalchemy as sa
from alembic.operations import Operations
from alembic.runtime.migration import MigrationContext

from tests.contracts.backends.postgres import PostgresContractBackend

MIGRATION = Path(__file__).parents[3] / "alembic" / "versions" / "0028_customer_optional_phone.py"


def _migration() -> ModuleType:
    spec = importlib.util.spec_from_file_location("customer_optional_phone", MIGRATION)
    if spec is None or spec.loader is None:
        msg = f"Migration illisible : {MIGRATION}"
        raise RuntimeError(msg)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def _columns(connection: sa.Connection) -> dict[str, dict[str, object]]:
    return {c["name"]: dict(c) for c in sa.inspect(connection).get_columns("customer")}


def _customer(connection: sa.Connection, phone: str | None, key: str | None) -> UUID:
    customer_id = uuid4()
    connection.execute(
        sa.text(
            "INSERT INTO customer (id, shop_id, version, name, phone, phone_key, kind, search_key,"
            " sort_key, created_by, created_at) VALUES (:id, :shop, 1, 'Ali', :phone, :key,"
            " 'individual', 'ali', 'ali', :by, now())"
        ),
        {"id": customer_id, "shop": uuid4(), "by": uuid4(), "phone": phone, "key": key},
    )
    return customer_id


def _released(connection: sa.Connection, customer_id: UUID) -> bool:
    found = connection.execute(
        sa.text("SELECT released FROM customer WHERE id = :id"), {"id": customer_id}
    ).scalar_one()
    return bool(found)


def test_downgrade_then_upgrade_copies_released(pg: PostgresContractBackend) -> None:
    migration = _migration()
    assert (migration.revision, migration.down_revision) == (
        "0028_customer_optional_phone", "0027_supplier_payment",
    )  # fmt: skip
    with (
        pg.engine.begin() as connection,
        Operations.context(MigrationContext.configure(connection)),
    ):
        assert _columns(connection)["phone"]["nullable"] is True  # base de test à la tête
        migration.downgrade()
        assert "released" not in _columns(connection)
        assert _columns(connection)["phone"]["nullable"] is False
        active = _customer(connection, "+237690000001", "+237690000001")
        withdrawn = _customer(connection, "+237690000002", None)
        migration.upgrade()
        states = (_released(connection, active), _released(connection, withdrawn))
        nullable = _columns(connection)["phone"]["nullable"]
        connection.execute(
            sa.text("DELETE FROM customer WHERE id IN (:a, :b)"), {"a": active, "b": withdrawn}
        )
    assert states == (False, True)
    assert nullable is True


def _add_phoneless_then_downgrade(pg: PostgresContractBackend) -> None:
    with (
        pg.engine.begin() as connection,
        Operations.context(MigrationContext.configure(connection)),
    ):
        _customer(connection, None, None)
        _migration().downgrade()  # l'exception annule la transaction : rien ne reste


def test_downgrade_is_refused_with_a_phoneless_customer(pg: PostgresContractBackend) -> None:
    with pytest.raises(RuntimeError, match="Retour arrière de 0028 impossible"):
        _add_phoneless_then_downgrade(pg)
    with pg.engine.connect() as connection:
        assert "released" in _columns(connection)
        left = connection.execute(sa.text("SELECT COUNT(*) FROM customer WHERE phone IS NULL"))
        assert left.scalar_one() == 0
