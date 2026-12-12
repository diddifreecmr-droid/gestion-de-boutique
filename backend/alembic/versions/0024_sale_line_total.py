"""Total de ligne saisi tel quel sur les ventes (textile v2, B2 ; spec § 5 point 1).

Révision : 0024_sale_line_total
Précédente : 0023_payment_mode_family
Créée le : 2026-12-12

- `sale_line.line_total_entered` (booléen, NOT NULL, défaut faux) : vrai quand le vendeur a
  saisi le total de la ligne ; `line_total` est alors conservé exactement et `unit_price` est
  dérivé pour l'affichage (total / quantité, arrondi demi vers le haut). Les lignes existantes
  restent « calculées » (faux) : aucune valeur ne change.
- Retour arrière : la colonne est retirée ; `line_total` et `unit_price` restent tels quels.
"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0024_sale_line_total"
down_revision: str | None = "0023_payment_mode_family"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "sale_line",
        sa.Column("line_total_entered", sa.Boolean, nullable=False, server_default=sa.false()),
    )


def downgrade() -> None:
    op.drop_column("sale_line", "line_total_entered")
