"""B3 — Signaler une vente annulée (`SALE_CANCEL_FLAG` ; spec textile v2 § 3 T6, § 6, § 7, § 11).

Le vendeur ne signale que **ses** ventes : la vente d'un autre vendeur → `PermissionDenied`
(403 `FORBIDDEN`, journalisé « Accès refusé » comme tout refus de droit) ; le propriétaire
signale n'importe quelle vente. Rien d'autre ne bouge : ni stock, ni créance, ni statut ; le
propriétaire garde l'annulation complète (`CancelSale`) sur une vente signalée. Deux fois, ou sur
une vente annulée → `INVALID_STATE_TRANSITION` (422). Journal « sensible ».

Hors connexion : **non rejoué** par la file `POST /sync`. Celle-ci ne rejoue que des *créations*
numérotées provisoirement (`sale.create`, `expense.create`, `Outcome.created` / `number`) et le
hors-ligne est éteint en V1 (recette M30). Un signalement vise une vente déjà connue du serveur
et se rejoue sans danger à la main (la seconde tentative répond 422, à lire comme « déjà fait »).
"""

from dataclasses import dataclass

from app.application.ports.clock import Clock
from app.application.ports.uow import UnitOfWorkFactory
from app.application.sales.ports import SaleRepository
from app.application.sales.retry import with_sale_retry
from app.application.sales.views import SaleView, view_of
from app.application.security.access import Access
from app.application.security.actor import Actor
from app.application.security.errors import PermissionDenied
from app.application.security.permissions import Permission
from app.application.security.policy import Policy
from app.application.shops.context import actor_shop, performer_of
from app.domain.sales.cancel_flag import flag_cancelled
from app.domain.sales.ids import SaleId


@dataclass(frozen=True, slots=True, kw_only=True)
class FlagCancelCommand:
    sale_id: SaleId
    reason: str | None = None


class FlagSaleCancel:
    def __init__(self, uow_factory: UnitOfWorkFactory, policy: Policy, clock: Clock) -> None:
        self._uow_factory = uow_factory
        self._policy = policy
        self._clock = clock

    def execute(self, actor: Actor, command: FlagCancelCommand) -> SaleView:
        access = self._policy.require(actor, Permission.SALE_CANCEL_FLAG)  # avant toute lecture
        return with_sale_retry(lambda: self._attempt(actor, access, command))

    def _attempt(self, actor: Actor, access: Access, command: FlagCancelCommand) -> SaleView:
        now = self._clock.now()
        with self._uow_factory(actor_shop(actor)) as uow:
            sales = SaleRepository.within(uow)
            sale = sales.get(command.sale_id)
            if access is Access.OWN and sale.seller_id != actor.user_id:
                raise PermissionDenied(actor, Permission.SALE_CANCEL_FLAG)
            flag_cancelled(sale, reason=command.reason, performer=performer_of(actor), now=now)
            sales.update(sale)
            uow.commit()
        return view_of(self._policy, actor, sale)
