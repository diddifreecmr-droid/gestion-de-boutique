"""Famille de mode de paiement (textile v2, B1 ; décision client 2026-12-12).

Révision : 0023_payment_mode_family
Précédente : 0022_shop_logo
Créée le : 2026-12-12

- `payment_mode.family` (`cash | mobile_money | other`), NOT NULL, défaut `other`. Les modes
  n'ont pas de code stable : le remplissage lit `name_key` (nom nettoyé, `casefold`) :
  `espèces` / `especes` / `cash` → `cash` ; `orange money`, tout nom contenant `mobile money`
  ou `momo` → `mobile_money` ; le reste → `other`. Aucun mode n'est renommé ni masqué.
- Boutiques Textile : « Mobile Money » (référence proposée, famille `mobile_money`) ajouté à la
  fin s'il manque (`name_key` = `mobile money`), version 1, sans entrée de journal.
- Retour arrière : la colonne est retirée ; les modes « Mobile Money » ajoutés **restent** (des
  paiements peuvent déjà les citer).
"""

import secrets
import time
import uuid
from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0023_payment_mode_family"
down_revision: str | None = "0022_shop_logo"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

CASH_KEYS = ("espèces", "especes", "cash")
MOBILE_KEYS = ("orange money",)
MOBILE_PATTERNS = ("%mobile money%", "%momo%")
MOBILE_MONEY = "Mobile Money"

_shop = sa.table("shop", sa.column("id", sa.Uuid), sa.column("profile_code", sa.String))
_mode = sa.table(
    "payment_mode",
    sa.column("id", sa.Uuid),
    sa.column("shop_id", sa.Uuid),
    sa.column("version", sa.BigInteger),
    sa.column("name", sa.String),
    sa.column("name_key", sa.String),
    sa.column("reference_required", sa.Boolean),
    sa.column("active", sa.Boolean),
    sa.column("display_order", sa.Integer),
    sa.column("family", sa.String),
)


def _uuid7() -> uuid.UUID:
    """UUIDv7 (RFC 9562 § 5.7), comme `EntityId.new()` : les dépôts refusent un autre format."""
    millis = time.time_ns() // 1_000_000
    rand = secrets.randbits(74)
    value = (millis << 80) | (0x7 << 76) | ((rand >> 62) << 64) | (0b10 << 62)
    return uuid.UUID(int=value | (rand & ((1 << 62) - 1)))


def _backfill(connection: sa.Connection) -> None:
    key = _mode.c.name_key
    connection.execute(_mode.update().where(key.in_(CASH_KEYS)).values(family="cash"))
    mobile = sa.or_(key.in_(MOBILE_KEYS), *(key.like(p) for p in MOBILE_PATTERNS))
    connection.execute(_mode.update().where(mobile).values(family="mobile_money"))


def _add_mobile_money(connection: sa.Connection) -> None:
    textile = connection.execute(sa.select(_shop.c.id).where(_shop.c.profile_code == "textile"))
    rows = []
    for shop_id in textile.scalars():
        mine = _mode.c.shop_id == shop_id
        present = connection.execute(
            sa.select(sa.func.count()).where(mine, _mode.c.name_key == MOBILE_MONEY.casefold())
        ).scalar_one()
        if present:
            continue
        last = connection.execute(sa.select(sa.func.max(_mode.c.display_order)).where(mine))
        rows.append(
            {
                "id": _uuid7(),
                "shop_id": shop_id,
                "version": 1,
                "name": MOBILE_MONEY,
                "name_key": MOBILE_MONEY.casefold(),
                "reference_required": True,
                "active": True,
                "display_order": (last.scalar_one() or 0) + 1,
                "family": "mobile_money",
            }
        )
    if rows:
        connection.execute(_mode.insert(), rows)


def upgrade() -> None:
    op.add_column(
        "payment_mode",
        sa.Column("family", sa.String(16), nullable=False, server_default="other"),
    )
    connection = op.get_bind()
    _backfill(connection)
    _add_mobile_money(connection)


def downgrade() -> None:
    op.drop_column("payment_mode", "family")
