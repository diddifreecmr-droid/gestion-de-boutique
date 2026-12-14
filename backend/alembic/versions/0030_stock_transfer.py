"""Déplacements de stock entre lieux, en deux temps (Motos v2 M4 ; deplacements.md).

Révision : 0030_stock_transfer
Précédente : 0029_sale_line_note
Créée le : 2026-12-14

- `stock_transfer` : le document (numéro `T-…` unique par boutique, départ, arrivée, état
  En route / Reçu en partie / Reçu / Annulé, note, auteur, instants de création, de dernière
  réception et d'annulation).
- `stock_transfer_line` : un modèle par ligne, nombre envoyé (> 0) et reçu (cumulé, 0 à
  l'envoyé). Les mouvements de stock restent dans `stock_movement` (types existants
  « Départ déplacement » / « Arrivée déplacement »).
- Tables nouvelles seulement : aucune donnée existante touchée. Aucune clé étrangère.
- Retour arrière : les deux tables sont retirées (les mouvements déjà postés restent).
"""

from collections.abc import Sequence
from decimal import Decimal

import sqlalchemy as sa

from alembic import op

revision: str = "0030_stock_transfer"
down_revision: str | None = "0029_sale_line_note"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

_TS = sa.DateTime(timezone=True)


def _qty() -> sa.Numeric[Decimal]:
    return sa.Numeric(precision=12, scale=1)


def upgrade() -> None:
    op.create_table(
        "stock_transfer",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("shop_id", sa.Uuid(), nullable=False),
        sa.Column("version", sa.BigInteger(), nullable=False),
        sa.Column("number", sa.String(length=32), nullable=False),
        sa.Column("from_location_id", sa.Uuid(), nullable=False),
        sa.Column("to_location_id", sa.Uuid(), nullable=False),
        sa.Column("status", sa.String(length=24), nullable=False),
        sa.Column("note", sa.String(length=500), nullable=True),
        sa.Column("author_id", sa.Uuid(), nullable=False),
        sa.Column("created_at", _TS, nullable=False),
        sa.Column("received_at", _TS, nullable=True),
        sa.Column("cancelled_at", _TS, nullable=True),
        sa.CheckConstraint("version >= 1", name=op.f("stock_transfer_version_positive_check")),
        sa.PrimaryKeyConstraint("id", name=op.f("stock_transfer_pkey")),
        sa.UniqueConstraint("shop_id", "number", name="stock_transfer_number"),
    )
    op.create_index("stock_transfer_shop_created_idx", "stock_transfer", ["shop_id", "created_at"])
    op.create_table(
        "stock_transfer_line",
        sa.Column("transfer_id", sa.Uuid(), nullable=False),
        sa.Column("article_id", sa.Uuid(), nullable=False),
        sa.Column("shop_id", sa.Uuid(), nullable=False),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.Column("unit", sa.String(length=8), nullable=False),
        sa.Column("sent", _qty(), nullable=False),
        sa.Column("received", _qty(), nullable=False),
        sa.CheckConstraint("sent > 0", name=op.f("stock_transfer_line_sent_positive_check")),
        sa.CheckConstraint(
            "received >= 0 AND received <= sent",
            name=op.f("stock_transfer_line_received_within_sent_check"),
        ),
        sa.PrimaryKeyConstraint("transfer_id", "article_id", name=op.f("stock_transfer_line_pkey")),
    )


def downgrade() -> None:
    op.drop_table("stock_transfer_line")
    op.drop_index("stock_transfer_shop_created_idx", table_name="stock_transfer")
    op.drop_table("stock_transfer")
