"""Port de requête `SellerQueries` (textile v2, T15 / B9) : ce qu'il manque à `DashboardQueries`
pour les **ventes par vendeur** du tableau de bord du gérant.

Les sommes de vente de `DashboardQueries` acceptent déjà `seller` (`sales_by_day`,
`cancelled_by_day`, `returns_by_day`) : les indicateurs d'un vendeur (`indicators.py`) se
calculent avec elles. Ce port ajoute :

- `sellers` : vendeurs d'au moins une vente **non signalée** (B3) datée de la période ou annulée
  pendant la période (jour de Douala de `cancelled_at`), triés par identifiant ;
- `money_flows(seller=…)` : les mouvements de `DashboardQueries.money_flows` restreints aux
  ventes de ce vendeur : paiements de vente (`SALE_CASH`, `SALE_DEPOSIT`, `SALE_CANCELLED`) des
  ventes non signalées dont il est le vendeur ; versements (`INSTALLMENT`,
  `INSTALLMENT_CANCELLED`) des créances **nées de ses ventes** (`sale_id`) ; remboursements
  (`REFUND`) des retours de ses ventes. Une créance du cahier (sans vente) n'a pas de vendeur :
  hors portée, même avec un vendeur responsable. Mêmes journées que `DashboardQueries`.

Même sémantique mémoire et SQL (`tests/contracts/test_sellers_contract.py`).
"""

from abc import abstractmethod
from datetime import date

from app.application.ports.shop_bound import ShopBoundPort
from app.application.reporting.ports import MoneyFlow
from app.domain.shared.ids import UserId


class SellerQueries(ShopBoundPort):
    """Agrégats en lecture seule ; listes déterministes (identifiant, puis journée et clé)."""

    @abstractmethod
    def sellers(self, first_day: date, last_day: date) -> list[UserId]:
        """Vendeurs ayant vendu (ou dont une vente a été annulée) pendant la période."""

    @abstractmethod
    def money_flows(self, first_day: date, last_day: date, *, seller: UserId) -> list[MoneyFlow]:
        """Mouvements d'argent de la période sur les ventes de ce vendeur."""
