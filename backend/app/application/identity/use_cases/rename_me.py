"""`PATCH /me` : l'utilisateur connecté change **son** nom (« Mon compte », décision du 15/12/2026).

Ouvert à tout compte connecté, administrateur plateforme compris, comme `GET /me`. Le nom est
celui du compte : il change partout où la personne apparaît. `UserRenamed` est inscrit au
journal de chacune de ses boutiques (règle de `audit/identity_events.py`), dans la même
transaction. Renvoie la même vue que `GET /me`.
"""

from app.application.identity.uow import IdentityUnitOfWorkFactory
from app.application.identity.use_cases.authenticate import AuthenticatedUser
from app.application.identity.use_cases.get_me import GetMe, MeView
from app.application.ports.clock import Clock


class RenameMe:
    def __init__(self, uow_factory: IdentityUnitOfWorkFactory, get_me: GetMe, clock: Clock) -> None:
        self._uow_factory = uow_factory
        self._get_me = get_me
        self._clock = clock

    def execute(self, identity: AuthenticatedUser, name: str) -> MeView:
        with self._uow_factory() as uow:
            user = uow.users.get(identity.user_id)
            if user.rename(name, self._clock.now()):
                uow.users.update(user)
                uow.commit()
        return self._get_me.execute(identity)
