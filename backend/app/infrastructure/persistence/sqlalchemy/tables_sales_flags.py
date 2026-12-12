"""Table du signalement d'annulation d'une vente (textile v2, B3 ; migration `0025`).

`sale_cancel_flag` : une ligne par vente signalée (`sale_id` clé primaire, donc unique) ;
`flagged_by`, `flagged_at`, `reason` facultatif. Enfant **réécrit** avec la vente par
`SqlSaleRepository` (`sales_flag_rows.py`). Les agrégats du tableau de bord excluent les ventes
qui ont une ligne ici (`reporting_sales.py : unflagged`). Aucune clé étrangère (comme le socle).
"""

import sqlalchemy as sa

from app.infrastructure.persistence.sqlalchemy.schema import metadata

sale_cancel_flag = sa.Table(
    "sale_cancel_flag",
    metadata,
    sa.Column("sale_id", sa.Uuid, primary_key=True),
    sa.Column("shop_id", sa.Uuid, nullable=False),
    sa.Column("flagged_by", sa.Uuid, nullable=False),
    sa.Column("flagged_at", sa.DateTime(timezone=True), nullable=False),
    sa.Column("reason", sa.String(500), nullable=True),
    sa.Index("sale_cancel_flag_shop_idx", "shop_id", "flagged_at"),
)
