"""Ventes par vendeur du tableau de bord (textile v2, T15 / B9 ; parcours « 2 bis. Par vendeur »).

Propriétaire seul (`DASHBOARD_READ`, comme le tableau de bord) ; mêmes périodes
(`periods.resolve_period`). Pour chaque vendeur de la période (`SellerQueries.sellers`), les
indicateurs sont ceux du tableau de bord **restreints à ses ventes** (`indicators.daily_figures`
sur les sommes `seller=…` et sur `SellerQueries.money_flows`) :

- `sales_count`, `sold` : ventes datées de la période moins celles annulées pendant la période,
  moins les retours de la période ; ventes signalées annulées exclues (B3) ;
- `collected` : argent réellement reçu sur ses ventes (paiements, versements de ses créances,
  moins annulations et remboursements) ; la somme des vendeurs peut donc différer de l'« Argent
  encaissé » global, qui compte aussi les versements des créances du cahier.

Le nom du vendeur vient du compte **plateforme** (comme sur un reçu) ; compte introuvable →
erreur. Tri : montant vendu décroissant, puis nom. Jamais servi depuis un cache (`no-store`).
"""

from collections.abc import Iterable
from dataclasses import dataclass, replace
from datetime import date

from app.application.identity.uow import IdentityUnitOfWorkFactory
from app.application.ports.clock import Clock
from app.application.ports.uow import UnitOfWork, UnitOfWorkFactory
from app.application.reporting.indicators import Figures, daily_figures, total_of
from app.application.reporting.periods import Period, PeriodKind, resolve_period
from app.application.reporting.reading import inputs_of
from app.application.reporting.seller_ports import SellerQueries
from app.application.security.actor import Actor
from app.application.security.permissions import Permission
from app.application.security.policy import Policy
from app.application.shops.context import actor_shop
from app.domain.shared.ids import UserId


@dataclass(frozen=True, slots=True, kw_only=True)
class SellerFigures:
    user_id: UserId
    name: str
    sales_count: int
    sold: int
    collected: int


@dataclass(frozen=True, slots=True, kw_only=True)
class SellerTotals:
    sales_count: int
    sold: int
    collected: int


@dataclass(frozen=True, slots=True, kw_only=True)
class SellersReport:
    period: Period
    sellers: list[SellerFigures]
    totals: SellerTotals


def totals_of(sellers: Iterable[SellerFigures]) -> SellerTotals:
    found = list(sellers)
    return SellerTotals(
        sales_count=sum(s.sales_count for s in found),
        sold=sum(s.sold for s in found),
        collected=sum(s.collected for s in found),
    )


def seller_figures(uow: UnitOfWork, period: Period, seller: UserId) -> Figures:
    """Indicateurs du tableau de bord restreints aux ventes d'un vendeur."""
    flows = SellerQueries.within(uow).money_flows(period.first_day, period.last_day, seller=seller)
    inputs = replace(inputs_of(uow, period, seller=seller), flows=flows)
    return total_of(daily_figures(period.each_day(), inputs))


class ReadSellers:
    def __init__(
        self,
        uow_factory: UnitOfWorkFactory,
        platform: IdentityUnitOfWorkFactory,
        policy: Policy,
        clock: Clock,
    ) -> None:
        self._uow_factory = uow_factory
        self._platform = platform
        self._policy = policy
        self._clock = clock

    def execute(
        self,
        actor: Actor,
        kind: PeriodKind = PeriodKind.TODAY,
        first_day: date | None = None,
        last_day: date | None = None,
    ) -> SellersReport:
        self._policy.require(actor, Permission.DASHBOARD_READ)
        period = resolve_period(kind, self._clock.today(), first_day, last_day)
        with self._uow_factory(actor_shop(actor)) as uow:
            found = SellerQueries.within(uow).sellers(period.first_day, period.last_day)
            figures = {seller: seller_figures(uow, period, seller) for seller in found}
        names = self._names(figures)
        sellers = sorted(
            (
                SellerFigures(
                    user_id=seller,
                    name=names[seller],
                    sales_count=f.sales_count,
                    sold=f.sales,
                    collected=f.collected,
                )
                for seller, f in figures.items()
            ),
            key=lambda s: (-s.sold, s.name, str(s.user_id.value)),
        )
        return SellersReport(period=period, sellers=sellers, totals=totals_of(sellers))

    def _names(self, sellers: Iterable[UserId]) -> dict[UserId, str]:
        wanted = set(sellers)
        if not wanted:
            return {}
        with self._platform() as uow:
            return {seller: uow.users.get(seller).name for seller in wanted}
