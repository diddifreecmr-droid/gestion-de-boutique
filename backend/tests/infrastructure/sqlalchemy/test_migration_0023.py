"""Migration 0023 : `payment_mode.family` rempli d'après le nom (`name_key`) des modes existants,
« Mobile Money » ajouté aux boutiques Textile qui ne l'ont pas ; retour arrière : colonne
retirée."""

import uuid
from pathlib import Path

import sqlalchemy as sa
from alembic.config import Config

from alembic import command
from app.domain.shared.ids import is_uuid7
from tests.contracts.backends.sql import ALEMBIC_INI
from tests.infrastructure.sqlalchemy.conftest import sqlite_engine

BEFORE = "0022_shop_logo"


def _config(connection: sa.Connection) -> Config:
    config = Config(str(ALEMBIC_INI))
    config.attributes["connection"] = connection
    return config


def _shop(connection: sa.Connection, profile: str) -> uuid.UUID:
    shop_id = uuid.uuid4()
    connection.execute(
        sa.text(
            "INSERT INTO shop (id, shop_id, version, account_id, name, profile_code, city, phone,"
            " enabled_modules, status, created_at) VALUES (:id, :id, 1, :acc, 'B', :p, 'Douala',"
            " '233000000', '[]', 'active', '2026-12-01 00:00:00')"
        ),
        {"id": shop_id.hex, "acc": uuid.uuid4().hex, "p": profile},
    )
    return shop_id


def _mode(connection: sa.Connection, shop_id: uuid.UUID, name: str, order: int) -> None:
    connection.execute(
        sa.text(
            "INSERT INTO payment_mode (id, shop_id, version, name, name_key, reference_required,"
            " active, display_order) VALUES (:id, :shop, 1, :name, :key, 0, 1, :order)"
        ),
        {"id": uuid.uuid4().hex, "shop": shop_id.hex, "name": name, "key": name.casefold(),
         "order": order},
    )  # fmt: skip


def _modes(connection: sa.Connection, shop_id: uuid.UUID) -> dict[str, tuple[str, int]]:
    rows = connection.execute(
        sa.text("SELECT name, family, display_order FROM payment_mode WHERE shop_id = :s"),
        {"s": shop_id.hex},
    ).all()
    return {name: (family, order) for name, family, order in rows}


def test_families_are_backfilled_and_textile_gets_mobile_money(tmp_path: Path) -> None:
    engine = sqlite_engine(str(tmp_path / "family.db"))
    with engine.begin() as connection:
        command.upgrade(_config(connection), BEFORE)
        textile, motos, ready = (
            _shop(connection, "textile"),
            _shop(connection, "motos"),
            _shop(connection, "textile"),
        )
        names = ("Espèces", "Orange Money", "MTN Mobile Money", "Virement", "Wave", "MTN MoMo")
        for order, name in enumerate(names, start=1):
            _mode(connection, textile, name, order)
            _mode(connection, motos, name, order)
        _mode(connection, ready, "mobile money", 4)
    with engine.begin() as connection:
        command.upgrade(_config(connection), "head")
        textile_modes = _modes(connection, textile)
        motos_modes = _modes(connection, motos)
        ready_modes = _modes(connection, ready)
        (added_id,) = connection.execute(
            sa.text("SELECT id FROM payment_mode WHERE shop_id = :s AND name = 'Mobile Money'"),
            {"s": textile.hex},
        ).scalars()
    expected = {
        "Espèces": "cash",
        "Orange Money": "mobile_money",
        "MTN Mobile Money": "mobile_money",
        "Virement": "other",
        "Wave": "other",
        "MTN MoMo": "mobile_money",
    }
    assert {n: f for n, (f, _) in motos_modes.items()} == expected
    assert {n: f for n, (f, _) in textile_modes.items()} == expected | {
        "Mobile Money": "mobile_money"
    }
    assert textile_modes["Mobile Money"][1] == len(names) + 1  # ajouté à la fin
    assert ready_modes == {"mobile money": ("mobile_money", 4)}  # déjà présent : pas de doublon
    assert is_uuid7(uuid.UUID(str(added_id)))
    with engine.begin() as connection:
        command.downgrade(_config(connection), BEFORE)
        columns = {c["name"] for c in sa.inspect(connection).get_columns("payment_mode")}
    assert "family" not in columns
    engine.dispose()
