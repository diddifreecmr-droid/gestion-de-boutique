"""Migration 0024 : `sale_line.line_total_entered` ajouté (NOT NULL, faux par défaut), les lignes
existantes restent « calculées » et gardent `line_total` / `unit_price` ; retour arrière : colonne
retirée."""

import uuid
from pathlib import Path

import sqlalchemy as sa
from alembic.config import Config

from alembic import command
from tests.contracts.backends.sql import ALEMBIC_INI
from tests.infrastructure.sqlalchemy.conftest import sqlite_engine

BEFORE = "0023_payment_mode_family"


def _config(connection: sa.Connection) -> Config:
    config = Config(str(ALEMBIC_INI))
    config.attributes["connection"] = connection
    return config


def _line(connection: sa.Connection, sale_id: uuid.UUID) -> None:
    connection.execute(
        sa.text(
            "INSERT INTO sale_line (sale_id, position, shop_id, article_id, article_name_snapshot,"
            " sale_mode, quantity, stock_unit, stock_qty, unit_price, line_total)"
            " VALUES (:sale, 0, :shop, :article, 'Wax', 'meter', 3, 'meter', 3, 3333, 9999)"
        ),
        {"sale": sale_id.hex, "shop": uuid.uuid4().hex, "article": uuid.uuid4().hex},
    )


def test_existing_lines_stay_computed_and_downgrade_removes_the_column(tmp_path: Path) -> None:
    engine = sqlite_engine(str(tmp_path / "line_total.db"))
    sale_id = uuid.uuid4()
    with engine.begin() as connection:
        command.upgrade(_config(connection), BEFORE)
        _line(connection, sale_id)
    with engine.begin() as connection:
        command.upgrade(_config(connection), "head")
        row = connection.execute(
            sa.text(
                "SELECT unit_price, line_total, line_total_entered FROM sale_line"
                " WHERE sale_id = :s"
            ),
            {"s": sale_id.hex},
        ).one()
        column = next(
            c for c in sa.inspect(connection).get_columns("sale_line")
            if c["name"] == "line_total_entered"
        )  # fmt: skip
    assert tuple(row) == (3333, 9999, 0)
    assert column["nullable"] is False
    with engine.begin() as connection:
        command.downgrade(_config(connection), BEFORE)
        columns = {c["name"] for c in sa.inspect(connection).get_columns("sale_line")}
        kept = connection.execute(sa.text("SELECT line_total FROM sale_line")).scalar_one()
    assert "line_total_entered" not in columns
    assert kept == 9999
    engine.dispose()
