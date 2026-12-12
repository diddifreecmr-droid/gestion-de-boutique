"""Tissus les plus vendus du gérant (textile v2, T15 / B9) : `GET /dashboard/top-fabrics`.

Propriétaire seul (`DASHBOARD_READ`, comme le tableau de bord ; aucun coût ni marge n'est
rendu, `COST_READ` n'est donc pas exigé). Mêmes périodes que le tableau de bord. Les sommes
viennent de `MarginQueries.sold_by_article` (ventes non annulées et non signalées, B3) ; le
classement est fait par `top_fabrics.top_sold`. Jamais servi depuis un cache (`no-store`).
"""

from dataclasses import dataclass
from datetime import date

from app.application.ports.clock import Clock
from app.application.ports.uow import UnitOfWorkFactory
from app.application.reporting.margin_ports import MarginQueries
from app.application.reporting.periods import Period, PeriodKind, resolve_period
from app.application.reporting.top_fabrics import DEFAULT_LIMIT, TopItem, top_sold
from app.application.security.actor import Actor
from app.application.security.permissions import Permission
from app.application.security.policy import Policy
from app.application.shops.context import actor_shop


@dataclass(frozen=True, slots=True, kw_only=True)
class TopFabricsReport:
    period: Period
    limit: int
    items: list[TopItem]


class ReadTopFabrics:
    def __init__(self, uow_factory: UnitOfWorkFactory, policy: Policy, clock: Clock) -> None:
        self._uow_factory = uow_factory
        self._policy = policy
        self._clock = clock

    def execute(
        self,
        actor: Actor,
        kind: PeriodKind = PeriodKind.TODAY,
        first_day: date | None = None,
        last_day: date | None = None,
        *,
        limit: int = DEFAULT_LIMIT,
    ) -> TopFabricsReport:
        self._policy.require(actor, Permission.DASHBOARD_READ)
        period = resolve_period(kind, self._clock.today(), first_day, last_day)
        with self._uow_factory(actor_shop(actor)) as uow:
            rows = MarginQueries.within(uow).sold_by_article(period.first_day, period.last_day)
        return TopFabricsReport(period=period, limit=limit, items=top_sold(rows, limit))
