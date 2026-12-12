"""Migration 0025 : table `sale_cancel_flag` (une ligne par vente signalée, `sale_id` unique),
index `(shop_id, flagged_at)` ; retour arrière : table supprimée, ventes intactes."""

import uuid
from pathlib import Path

import pytest
import sqlalchemy as sa
from alembic.config import Config
from sqlalchemy.exc import IntegrityError

from alembic import command
from tests.contracts.backends.sql import ALEMBIC_INI
from tests.infrastructure.sqlalchemy.conftest import sqlite_engine

BEFORE = "0024_sale_line_total"


def _config(connection: sa.Connection) -> Config:
    config = Config(str(ALEMBIC_INI))
    config.attributes["connection"] = connection
    return config


def _flag(connection: sa.Connection, sale_id: uuid.UUID, reason: str | None) -> None:
    connection.execute(
        sa.text(
            "INSERT INTO sale_cancel_flag (sale_id, shop_id, flagged_by, flagged_at, reason)"
            " VALUES (:sale, :shop, :who, '2026-12-12 10:00:00', :reason)"
        ),
        {"sale": sale_id.hex, "shop": uuid.uuid4().hex, "who": uuid.uuid4().hex,
         "reason": reason},
    )  # fmt: skip


def test_table_is_created_unique_per_sale_and_dropped_on_downgrade(tmp_path: Path) -> None:
    engine = sqlite_engine(str(tmp_path / "flag.db"))
    with engine.begin() as connection:
        command.upgrade(_config(connection), BEFORE)
        assert "sale_cancel_flag" not in sa.inspect(connection).get_table_names()
    with engine.begin() as connection:
        command.upgrade(_config(connection), "head")
        inspector = sa.inspect(connection)
        columns = {c["name"]: c["nullable"] for c in inspector.get_columns("sale_cancel_flag")}
        assert columns == {"sale_id": False, "shop_id": False, "flagged_by": False,
                           "flagged_at": False, "reason": True}  # fmt: skip
        assert inspector.get_pk_constraint("sale_cancel_flag")["constrained_columns"] == ["sale_id"]
        assert {i["name"] for i in inspector.get_indexes("sale_cancel_flag")} == {
            "sale_cancel_flag_shop_idx"
        }
        sale_id = uuid.uuid4()
        _flag(connection, sale_id, None)
    with engine.begin() as connection, pytest.raises(IntegrityError):
        _flag(connection, sale_id, "deux fois")  # une seule ligne par vente
    with engine.begin() as connection:
        (stored,) = connection.execute(
            sa.text("SELECT reason FROM sale_cancel_flag WHERE sale_id = :s"), {"s": sale_id.hex}
        ).scalars()
        assert stored is None
        command.downgrade(_config(connection), BEFORE)
        assert "sale_cancel_flag" not in sa.inspect(connection).get_table_names()
    engine.dispose()
