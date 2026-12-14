"""« Détail » libre d'une ligne de vente (Prêt-à-porter v2, P3 ; pret-a-porter.md).

Révision : 0029_sale_line_note
Précédente : 0028_customer_optional_phone
Créée le : 2026-12-14

- `sale_line.note` (texte, 120 caractères au plus, facultatif) : ce que le vendeur note sur la
  ligne (« 2 M, 1 L » : tailles, lot). Imprimé sur le reçu et montré dans le détail de la vente ;
  **aucun effet** sur le stock. Les lignes existantes restent sans détail (`NULL`).
- Retour arrière : la colonne est retirée (les détails saisis sont perdus).
"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0029_sale_line_note"
down_revision: str | None = "0028_customer_optional_phone"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("sale_line", sa.Column("note", sa.String(length=120), nullable=True))


def downgrade() -> None:
    with op.batch_alter_table("sale_line") as batch:
        batch.drop_column("note")
