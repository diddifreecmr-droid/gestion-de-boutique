"""Tables des déplacements de stock (Motos v2 M4, docs/parcours/deplacements.md).

- `stock_transfer` : le document (numéro `T-…` unique par boutique, lieux de départ et
  d'arrivée, état, note, auteur, instants) ; `version` pour le verrou optimiste.
- `stock_transfer_line` : un modèle par ligne, envoyé et reçu (cumulé), réécrites avec le
  document (l'agrégat est enregistré d'un bloc, comme l'inventaire).
- Aucune clé étrangère (intégrité garantie par l'application, comme pour le socle).
"""

import sqlalchemy as sa

from app.infrastructure.persistence.sqlalchemy.schema import metadata

_TS = sa.DateTime(timezone=True)
_QTY = sa.Numeric(12, 1)

stock_transfer = sa.Table(
    "stock_transfer",
    metadata,
    sa.Column("id", sa.Uuid, primary_key=True),
    sa.Column("shop_id", sa.Uuid, nullable=False),
    sa.Column("version", sa.BigInteger, nullable=False),
    sa.Column("number", sa.String(32), nullable=False),
    sa.Column("from_location_id", sa.Uuid, nullable=False),
    sa.Column("to_location_id", sa.Uuid, nullable=False),
    sa.Column("status", sa.String(24), nullable=False),
    sa.Column("note", sa.String(500), nullable=True),
    sa.Column("author_id", sa.Uuid, nullable=False),
    sa.Column("created_at", _TS, nullable=False),
    sa.Column("received_at", _TS, nullable=True),
    sa.Column("cancelled_at", _TS, nullable=True),
    sa.UniqueConstraint("shop_id", "number", name="stock_transfer_number"),
    sa.Index("stock_transfer_shop_created_idx", "shop_id", "created_at"),
    sa.CheckConstraint("version >= 1", name="version_positive"),
)

stock_transfer_line = sa.Table(
    "stock_transfer_line",
    metadata,
    sa.Column("transfer_id", sa.Uuid, nullable=False),
    sa.Column("article_id", sa.Uuid, nullable=False),
    sa.Column("shop_id", sa.Uuid, nullable=False),
    sa.Column("position", sa.Integer, nullable=False),
    sa.Column("unit", sa.String(8), nullable=False),
    sa.Column("sent", _QTY, nullable=False),
    sa.Column("received", _QTY, nullable=False),
    sa.PrimaryKeyConstraint("transfer_id", "article_id"),
    sa.CheckConstraint("sent > 0", name="sent_positive"),
    sa.CheckConstraint("received >= 0 AND received <= sent", name="received_within_sent"),
)
"""Lignes d'un déplacement, réécrites avec lui."""
