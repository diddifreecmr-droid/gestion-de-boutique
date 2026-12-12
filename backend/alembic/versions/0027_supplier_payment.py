"""Règlement fournisseur réparti sur ses achats (textile v2, B5 ; spec § 5 point 5).

Révision : 0027_supplier_payment
Précédente : 0026_customer_payment
Créée le : 2026-12-12

- `supplier_settlement` : le regroupement d'un règlement réparti (fournisseur, montant total,
  mode, date, référence, note, payeur, instant d'enregistrement). La table `supplier_payment`
  existe déjà pour les paiements notés achat par achat : elle reste la vérité des parts.
- `supplier_payment.settlement_id` (nul pour un paiement noté achat par achat) : les paiements
  existants restent tels quels (valeur nulle).
- Aucune clé étrangère (intégrité garantie par l'application, comme pour le socle).
- Retour arrière : la table et la colonne sont retirées ; les paiements restent.
"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0027_supplier_payment"
down_revision: str | None = "0026_customer_payment"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "supplier_settlement",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("shop_id", sa.Uuid(), nullable=False),
        sa.Column("version", sa.BigInteger(), nullable=False),
        sa.Column("supplier_id", sa.Uuid(), nullable=False),
        sa.Column("amount", sa.BigInteger(), nullable=False),
        sa.Column("mode_id", sa.Uuid(), nullable=False),
        sa.Column("paid_on", sa.Date(), nullable=False),
        sa.Column("reference", sa.String(length=64), nullable=True),
        sa.Column("note", sa.String(length=500), nullable=True),
        sa.Column("paid_by", sa.Uuid(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("version >= 1", name=op.f("supplier_settlement_version_positive_check")),
        sa.CheckConstraint("amount > 0", name=op.f("supplier_settlement_amount_positive_check")),
        sa.PrimaryKeyConstraint("id", name=op.f("supplier_settlement_pkey")),
    )
    op.create_index(
        "supplier_settlement_shop_supplier_idx", "supplier_settlement", ["shop_id", "supplier_id"]
    )
    with op.batch_alter_table("supplier_payment") as batch:
        batch.add_column(sa.Column("settlement_id", sa.Uuid(), nullable=True))


def downgrade() -> None:
    with op.batch_alter_table("supplier_payment") as batch:
        batch.drop_column("settlement_id")
    op.drop_index("supplier_settlement_shop_supplier_idx", table_name="supplier_settlement")
    op.drop_table("supplier_settlement")
