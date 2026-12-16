"""Droits d'offre : ce que l'offre d'une boutique lui ouvre (TR-26, D17, specs § 6.5).

Décision du client du 2026-12-16 : **toutes les applications en version complète**, sans
paiement ni abonnement. L'unique offre, gratuite permanente (CDC § 1.1), ouvre donc tous les
droits, `offline_capture` (saisie hors connexion) compris. La surcharge par boutique de
l'administrateur reste possible côté serveur, mais la console ne l'affiche plus.
"""

from collections.abc import Mapping
from enum import StrEnum
from types import MappingProxyType


class Entitlement(StrEnum):
    """Code stable d'un droit d'offre (stocké, renvoyé dans `error.details`)."""

    OFFLINE_CAPTURE = "offline_capture"
    """Saisie hors connexion et `POST /sync` (specs § 6.5) ; ouverte à toutes les boutiques."""


class PlanCode(StrEnum):
    FREE = "free"
    """Offre gratuite permanente (CDC § 1.1) : version complète, tous les droits."""


PLAN_ENTITLEMENTS: Mapping[PlanCode, frozenset[Entitlement]] = MappingProxyType(
    {PlanCode.FREE: frozenset({Entitlement.OFFLINE_CAPTURE})}
)
"""Droits ouverts par chaque offre ; une offre absente de la table est une erreur."""


def plan_grants(plan: PlanCode, entitlement: Entitlement) -> bool:
    """Vrai si l'offre `plan` comprend `entitlement` ; `KeyError` pour une offre inconnue."""
    if not isinstance(entitlement, Entitlement):
        msg = f"Droit d'offre inconnu : {entitlement!r}"
        raise TypeError(msg)
    return entitlement in PLAN_ENTITLEMENTS[plan]
