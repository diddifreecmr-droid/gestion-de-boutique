"""Migration 0030 : tables `stock_transfer` et `stock_transfer_line` créées vides, contraintes
posées (envoyé > 0, reçu de 0 à l'envoyé) ; retour arrière : tables retirées, le reste intact."""

import uuid
from pathlib import Path

import pytest
import sqlalchemy as sa
from alembic.config import Config

from alembic import command
from tests.contracts.backends.sql import ALEMBIC_INI
from tests.infrastructure.sqlalchemy.conftest import sqlite_engine

BEFORE = "0029_sale_line_note"


def _config(connection: sa.Connection) -> Config:
    config = Config(str(ALEMBIC_INI))
    config.attributes["connection"] = connection
    return config


def _line(connection: sa.Connection, sent: int, received: int) -> None:
    connection.execute(
        sa.text(
            "INSERT INTO stock_transfer_line (transfer_id, article_id, shop_id, position, unit,"
            " sent, received) VALUES (:t, :a, :s, 0, 'UNIT', :sent, :received)"
        ),
        {
            "t": uuid.uuid4().hex,
            "a": uuid.uuid4().hex,
            "s": uuid.uuid4().hex,
            "sent": sent,
            "received": received,
        },
    )


def test_tables_are_created_constrained_and_removed(tmp_path: Path) -> None:
    engine = sqlite_engine(str(tmp_path / "transfers.db"))
    with engine.begin() as connection:
        command.upgrade(_config(connection), BEFORE)
    with engine.begin() as connection:
        command.upgrade(_config(connection), "head")
        tables = set(sa.inspect(connection).get_table_names())
        _line(connection, 3, 2)
        count = connection.execute(sa.text("SELECT count(*) FROM stock_transfer")).scalar_one()
    assert {"stock_transfer", "stock_transfer_line"} <= tables
    assert count == 0
    for sent, received in ((0, 0), (2, 3)):
        with pytest.raises(sa.exc.IntegrityError), engine.begin() as connection:
            _line(connection, sent, received)
    with engine.begin() as connection:
        command.downgrade(_config(connection), BEFORE)
        after = set(sa.inspect(connection).get_table_names())
    assert not {"stock_transfer", "stock_transfer_line"} & after
    assert "stock_movement" in after
    engine.dispose()
