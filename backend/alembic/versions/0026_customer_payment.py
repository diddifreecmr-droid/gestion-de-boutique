"""Versement client réparti sur ses crédits (textile v2, B6 ; spec § 5 point 6).

Révision : 0026_customer_payment
Précédente : 0025_sale_cancel_flag
Créée le : 2026-12-12

- `customer_payment` : le regroupement d'un versement réparti (client, montant total, mode,
  date, référence, note « Commande », encaisseur, instant d'enregistrement).
- `installment.customer_payment_id` (nul pour un versement saisi créance par créance) et
  `installment.order_note` (note « Commande » recopiée sur chaque part) : les versements
  existants restent tels quels (valeurs nulles).
- Aucune clé étrangère (intégrité garantie par l'application, comme pour le socle).
- Retour arrière : la table et les deux colonnes sont retirées ; les versements restent.
"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0026_customer_payment"
down_revision: str | None = "0025_sale_cancel_flag"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "customer_payment",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("shop_id", sa.Uuid(), nullable=False),
        sa.Column("version", sa.BigInteger(), nullable=False),
        sa.Column("customer_id", sa.Uuid(), nullable=False),
        sa.Column("amount", sa.BigInteger(), nullable=False),
        sa.Column("mode_id", sa.Uuid(), nullable=False),
        sa.Column("paid_on", sa.Date(), nullable=False),
        sa.Column("reference", sa.String(length=64), nullable=True),
        sa.Column("order_note", sa.String(length=120), nullable=True),
        sa.Column("collected_by", sa.Uuid(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("version >= 1", name=op.f("customer_payment_version_positive_check")),
        sa.CheckConstraint("amount > 0", name=op.f("customer_payment_amount_positive_check")),
        sa.PrimaryKeyConstraint("id", name=op.f("customer_payment_pkey")),
    )
    op.create_index(
        "customer_payment_shop_customer_idx", "customer_payment", ["shop_id", "customer_id"]
    )
    with op.batch_alter_table("installment") as batch:
        batch.add_column(sa.Column("order_note", sa.String(length=120), nullable=True))
        batch.add_column(sa.Column("customer_payment_id", sa.Uuid(), nullable=True))


def downgrade() -> None:
    with op.batch_alter_table("installment") as batch:
        batch.drop_column("customer_payment_id")
        batch.drop_column("order_note")
    op.drop_index("customer_payment_shop_customer_idx", table_name="customer_payment")
    op.drop_table("customer_payment")
