"""Noms des encaisseurs (textile v2, T11) : « qui a encaissé » sur la fiche d'un client.

Les versements portent l'identifiant de leur auteur (`capture.created_by`) ; le nom vient du
compte **plateforme** (comme le nom du vendeur sur un reçu de vente, `sales/get_receipt.py`),
lu hors de la transaction de la boutique. Un compte introuvable fait échouer la lecture.
"""

from collections.abc import Iterable, Mapping

from app.application.identity.uow import IdentityUnitOfWorkFactory
from app.domain.receivables.receivable import Receivable
from app.domain.shared.ids import UserId


def collector_ids(receivables: Iterable[Receivable]) -> set[UserId]:
    return {i.capture.created_by for r in receivables for i in r.installments}


class CollectorNames:
    def __init__(self, platform: IdentityUnitOfWorkFactory) -> None:
        self._platform = platform

    def names_for(self, user_ids: Iterable[UserId]) -> Mapping[UserId, str]:
        wanted = set(user_ids)
        if not wanted:
            return {}
        with self._platform() as uow:
            return {user_id: uow.users.get(user_id).name for user_id in wanted}

    def of(self, receivables: Iterable[Receivable]) -> Mapping[UserId, str]:
        return self.names_for(collector_ids(receivables))
