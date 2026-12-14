"""Lire les déplacements de stock (Motos v2 M4 ; deplacements.md § 2) : propriétaire et
comptable (`TRANSFER_READ`).

Liste : « En route » en haut, puis « Reçu en partie », « Reçu », « Annulé » ; dans chaque
groupe, du plus récent au plus ancien. Filtre facultatif par état.
"""

from app.application.ports.clock import Clock
from app.application.ports.uow import UnitOfWorkFactory
from app.application.security.actor import Actor
from app.application.security.permissions import Permission
from app.application.security.policy import Policy
from app.application.shops.context import actor_shop
from app.application.stock.ports import TransferRepository
from app.application.stock.use_cases.transfer_views import TransferNames, TransferView, view_of
from app.domain.stock.ids import TransferId
from app.domain.stock.transfer import TransferStatus

STATUS_ORDER = (
    TransferStatus.IN_TRANSIT,
    TransferStatus.PARTIALLY_RECEIVED,
    TransferStatus.RECEIVED,
    TransferStatus.CANCELLED,
)


class ListTransfers:
    def __init__(self, uow_factory: UnitOfWorkFactory, policy: Policy, clock: Clock) -> None:
        self._uow_factory = uow_factory
        self._policy = policy
        self._clock = clock

    def execute(self, actor: Actor, status: TransferStatus | None = None) -> list[TransferView]:
        self._policy.require(actor, Permission.TRANSFER_READ)
        now = self._clock.now()
        with self._uow_factory(actor_shop(actor)) as uow:
            found = TransferRepository.within(uow).list_all()  # plus récent d'abord
            names = TransferNames.read(uow)
        chosen = [t for t in found if status is None or t.status is TransferStatus(status)]
        ordered = sorted(chosen, key=lambda t: STATUS_ORDER.index(t.status))  # tri stable
        return [view_of(actor, transfer, names, now) for transfer in ordered]


class GetTransfer:
    def __init__(self, uow_factory: UnitOfWorkFactory, policy: Policy, clock: Clock) -> None:
        self._uow_factory = uow_factory
        self._policy = policy
        self._clock = clock

    def execute(self, actor: Actor, transfer_id: TransferId) -> TransferView:
        self._policy.require(actor, Permission.TRANSFER_READ)
        with self._uow_factory(actor_shop(actor)) as uow:
            transfer = TransferRepository.within(uow).get(transfer_id)
            return view_of(actor, transfer, TransferNames.read(uow), self._clock.now())
