"""Événements journalisés d'un déplacement de stock (parcours Déplacements, Motos v2 M4).

Module `stock` du journal, comme l'ajustement et l'inventaire : création (le stock part du
lieu de départ), réception (complète ou en partie) et annulation (« sensible » : les motos
reviennent au lieu de départ).
"""

from dataclasses import dataclass

from app.domain.audit.values import AuditAction
from app.domain.stock.events import StockAuditedEvent


@dataclass(frozen=True, kw_only=True)
class TransferCreated(StockAuditedEvent):
    action = AuditAction.CREATE


@dataclass(frozen=True, kw_only=True)
class TransferReceived(StockAuditedEvent):
    action = AuditAction.VALIDATE


@dataclass(frozen=True, kw_only=True)
class TransferCancelled(StockAuditedEvent):
    action = AuditAction.CANCEL
    sensitive = True
