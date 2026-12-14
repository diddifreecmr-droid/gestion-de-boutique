"""Vue d'un déplacement de stock pour les écrans (Motos v2 M4) : noms des lieux et des modèles,
et « peut annuler » calculé pour l'acteur.

Droits (matrice § 4.2, Lot 2) : `TRANSFER_READ` / `TRANSFER_WRITE` au propriétaire et au
comptable ; `TRANSFER_CANCEL` : propriétaire toujours, comptable sur **son** déplacement, le
jour même (UC-TRF-04). Le vendeur et le chauffeur n'y ont pas accès.
"""

from collections.abc import Mapping
from dataclasses import dataclass
from datetime import datetime

from app.application.ports.uow import UnitOfWork
from app.application.security.access import Access
from app.application.security.actor import Actor
from app.application.security.errors import PermissionDenied
from app.application.security.permissions import Permission
from app.application.security.policy import Policy
from app.application.security.role_matrix import access_for
from app.application.stock.reading import all_articles, locations_by_id
from app.domain.catalog.ids import ArticleId
from app.domain.shared.business_day import business_date
from app.domain.shared.errors import InvalidStateTransition
from app.domain.shops.ids import LocationId
from app.domain.stock.transfer import Transfer, TransferStatus


@dataclass(frozen=True, slots=True, kw_only=True)
class TransferView:
    transfer: Transfer
    location_names: Mapping[LocationId, str]
    article_names: Mapping[ArticleId, str]
    can_cancel: bool


@dataclass(frozen=True, slots=True)
class TransferNames:
    locations: Mapping[LocationId, str]
    articles: Mapping[ArticleId, str]

    @classmethod
    def read(cls, uow: UnitOfWork) -> "TransferNames":
        places = {lid: loc.name for lid, loc in locations_by_id(uow).items()}
        return cls(places, {a.id: a.display_name for a in all_articles(uow)})


def cancellable(actor: Actor, transfer: Transfer, now: datetime) -> bool:
    """Même règle que `require_cancel`, sans lever (affichage du bouton)."""
    if actor.role is None or transfer.status is not TransferStatus.IN_TRANSIT:
        return False
    access = access_for(actor.role, Permission.TRANSFER_CANCEL)
    if access is Access.ALL:
        return True
    if access is Access.OWN:
        return transfer.author_id == actor.user_id and _same_day(transfer, now)
    return False


def require_cancel(policy: Policy, actor: Actor, transfer: Transfer, now: datetime) -> None:
    """Lève si l'acteur ne peut pas annuler `transfer` maintenant (l'état est vu par le domaine)."""
    access = policy.require(actor, Permission.TRANSFER_CANCEL)
    if access is Access.ALL:
        return
    if transfer.author_id != actor.user_id:
        raise PermissionDenied(actor, Permission.TRANSFER_CANCEL)
    if not _same_day(transfer, now):
        msg = "Le comptable n'annule son déplacement que le jour même"
        raise InvalidStateTransition(msg, details={"field": "created_at"})


def view_of(actor: Actor, transfer: Transfer, names: TransferNames, now: datetime) -> TransferView:
    missing = [lid for lid in (transfer.from_location_id, transfer.to_location_id)
               if lid not in names.locations]  # fmt: skip
    unknown = [line.article_id for line in transfer.lines if line.article_id not in names.articles]
    if missing or unknown:
        msg = f"Déplacement {transfer.number} : lieux {missing} ou modèles {unknown} introuvables"
        raise RuntimeError(msg)
    return TransferView(
        transfer=transfer,
        location_names=names.locations,
        article_names=names.articles,
        can_cancel=cancellable(actor, transfer, now),
    )


def _same_day(transfer: Transfer, now: datetime) -> bool:
    return business_date(transfer.created_at) == business_date(now)
