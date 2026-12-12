"""Signalement d'annulation d'une vente par le vendeur (textile v2, B3 ; spec § 5 point 2).

Révision : 0025_sale_cancel_flag
Précédente : 0024_sale_line_total
Créée le : 2026-12-12

- `sale_cancel_flag` : une ligne par vente signalée (`sale_id` clé primaire, donc unique) ;
  `flagged_by`, `flagged_at`, `reason` facultatif. Le stock et la créance ne bougent pas ; la
  vente sort des chiffres (Vendu, Encaissé, marge) tant qu'elle porte ce signalement.
- Aucune clé étrangère (intégrité garantie par l'application, comme pour le socle).
- Retour arrière : la table est supprimée ; les ventes restent telles quelles.
"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0025_sale_cancel_flag"
down_revision: str | None = "0024_sale_line_total"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "sale_cancel_flag",
        sa.Column("sale_id", sa.Uuid(), nullable=False),
        sa.Column("shop_id", sa.Uuid(), nullable=False),
        sa.Column("flagged_by", sa.Uuid(), nullable=False),
        sa.Column("flagged_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("reason", sa.String(length=500), nullable=True),
        sa.PrimaryKeyConstraint("sale_id", name=op.f("sale_cancel_flag_pkey")),
    )
    op.create_index("sale_cancel_flag_shop_idx", "sale_cancel_flag", ["shop_id", "flagged_at"])


def downgrade() -> None:
    op.drop_index("sale_cancel_flag_shop_idx", table_name="sale_cancel_flag")
    op.drop_table("sale_cancel_flag")
