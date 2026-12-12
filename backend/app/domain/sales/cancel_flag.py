"""Signalement d'annulation d'une vente par le vendeur (textile v2, B3 ; spec § 3 T6, § 11).

Le vendeur **marque** sa vente annulée : la vente garde son statut `valid`, son numéro, son
stock et sa créance (le gérant décidera plus tard d'une vraie annulation, UC-VEN-08), mais elle
**compte comme annulée** dans les chiffres (Vendu, Encaissé, marge, tableau de bord). Le motif
est facultatif. Signaler deux fois, ou signaler une vente déjà annulée → `InvalidStateTransition`
(422, convention des cycles de vie). Journal : mise à jour **sensible** (pastille, UC-JRN-01).
"""

from datetime import datetime

from app.domain.audit.values import Performer
from app.domain.purchasing.values import REASON_MAX_LENGTH
from app.domain.sales import events as ev
from app.domain.sales.sale import Sale
from app.domain.sales.values import CancelFlag
from app.domain.shared.errors import InvalidStateTransition, ValidationFailed


def optional_reason(reason: object) -> str | None:
    """Motif nettoyé (espaces repliés) ou `None` s'il est vide ; trop long → 400."""
    cleaned = " ".join(reason.split()) if isinstance(reason, str) else ""
    if len(cleaned) > REASON_MAX_LENGTH:
        msg = f"Motif de {REASON_MAX_LENGTH} caractères au plus"
        raise ValidationFailed(msg, details={"field": "reason"})
    return cleaned or None


def flag_cancelled(sale: Sale, *, reason: object, performer: Performer, now: datetime) -> None:
    """Pose le signalement sur une vente valide et non encore signalée ; dépose l'événement."""
    sale.require_valid()
    if sale.cancel_flag is not None:
        msg = "Cette vente est déjà signalée annulée"
        raise InvalidStateTransition(
            msg, details={"status": sale.status.value, "cancel_flag": "flagged"}
        )
    cleaned = optional_reason(reason)
    sale.cancel_flag = CancelFlag(at=now, by=performer.user_id, reason=cleaned)
    sale.events.record(
        ev.SaleCancelFlagged(
            shop_id=sale.shop_id,
            occurred_at=now,
            performer=performer,
            entity=sale.entity,
            summary=f"Vente {sale.number} signalée annulée",
            reason=cleaned,
        )
    )
