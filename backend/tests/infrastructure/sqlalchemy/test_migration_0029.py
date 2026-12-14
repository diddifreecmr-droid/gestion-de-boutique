"""Migration 0029 : `sale_line.note` ajouté (facultatif, 120 caractères), les lignes existantes
restent sans détail (`NULL`) ; retour arrière : colonne retirée, lignes intactes."""

import uuid
from pathlib import Path

import sqlalchemy as sa
from alembic.config import Config

from alembic import command
from tests.contracts.backends.sql import ALEMBIC_INI
from tests.infrastructure.sqlalchemy.conftest import sqlite_engine

BEFORE = "0028_customer_optional_phone"


def _config(connection: sa.Connection) -> Config:
    config = Config(str(ALEMBIC_INI))
    config.attributes["connection"] = connection
    return config


def _line(connection: sa.Connection, sale_id: uuid.UUID) -> None:
    connection.execute(
        sa.text(
            "INSERT INTO sale_line (sale_id, position, shop_id, article_id, article_name_snapshot,"
            " sale_mode, quantity, stock_unit, stock_qty, unit_price, line_total)"
            " VALUES (:sale, 0, :shop, :article, 'Robe', 'unit', 3, 'piece', 3, 4500, 13500)"
        ),
        {"sale": sale_id.hex, "shop": uuid.uuid4().hex, "article": uuid.uuid4().hex},
    )


def test_existing_lines_have_no_note_and_downgrade_removes_the_column(tmp_path: Path) -> None:
    engine = sqlite_engine(str(tmp_path / "line_note.db"))
    sale_id = uuid.uuid4()
    with engine.begin() as connection:
        command.upgrade(_config(connection), BEFORE)
        _line(connection, sale_id)
    with engine.begin() as connection:
        command.upgrade(_config(connection), "head")
        note = connection.execute(
            sa.text("SELECT note FROM sale_line WHERE sale_id = :s"), {"s": sale_id.hex}
        ).scalar_one()
        column = next(
            c for c in sa.inspect(connection).get_columns("sale_line") if c["name"] == "note"
        )
    assert note is None
    assert column["nullable"] is True
    with engine.begin() as connection:
        command.downgrade(_config(connection), BEFORE)
        columns = {c["name"] for c in sa.inspect(connection).get_columns("sale_line")}
        kept = connection.execute(sa.text("SELECT line_total FROM sale_line")).scalar_one()
    assert "note" not in columns
    assert kept == 13500
    engine.dispose()
