"""Téléphone du client facultatif (textile v2, B11 ; nouvelle-vente § 6 ter, créances).

Révision : 0028_customer_optional_phone
Précédente : 0027_supplier_payment
Créée le : 2026-12-14

Un client créé avec une vente à crédit (ou une dette ajoutée) peut n'avoir **aucun numéro**.

- `customer.phone` devient nullable. L'unicité `customer_phone` (sur `shop_id`, `phone_key`)
  reste telle quelle : les `NULL` ne se heurtent pas (Postgres, SQLite).
- `customer.released` (booléen) : client désactivé par l'annulation de son import (QC-6).
  Jusqu'ici déduit de `phone_key IS NULL`, ce qui ne tient plus sans numéro ; recopié pour les
  clients existants (`phone_key IS NULL` ⇔ désactivé, le téléphone étant alors obligatoire).
- Retour arrière : refusé (erreur explicite) si un client n'a pas de numéro — remettre la
  colonne obligatoire échouerait ; sinon la colonne `released` est retirée.
"""

from collections.abc import Sequence

import sqlalchemy as sa

from alembic import op

revision: str = "0028_customer_optional_phone"
down_revision: str | None = "0027_supplier_payment"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "customer",
        sa.Column("released", sa.Boolean(), nullable=False, server_default=sa.false()),
    )
    op.execute("UPDATE customer SET released = (phone_key IS NULL)")
    with op.batch_alter_table("customer") as batch:
        batch.alter_column("phone", existing_type=sa.String(length=16), nullable=True)


def _require_every_phone() -> None:
    missing = (
        op.get_bind()
        .execute(sa.text("SELECT COUNT(*) FROM customer WHERE phone IS NULL"))
        .scalar_one()
    )
    if missing:
        msg = (
            f"Retour arrière de 0028 impossible : {missing} client(s) sans numéro ;"
            " le téléphone ne peut pas redevenir obligatoire"
        )
        raise RuntimeError(msg)


def downgrade() -> None:
    _require_every_phone()
    with op.batch_alter_table("customer") as batch:
        batch.alter_column("phone", existing_type=sa.String(length=16), nullable=False)
        batch.drop_column("released")
