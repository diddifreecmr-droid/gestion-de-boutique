"""Solde et relevé d'un fournisseur (Textile v2, T18 ; parcours « Arrivages et fournisseurs »).

- `SupplierAccount` : le fournisseur et son reste dû (somme des restes de ses achats valides).
- `SupplierStatement` : reste dû, achats valides (du plus récent au plus ancien, avec coût,
  versé, reste) et paiements reçus (du plus récent au plus ancien, chaque part avec l'achat
  qu'elle solde et le règlement qui la regroupe) ; noms des modes de paiement pour l'écran.

Lectures pures sur une unité de travail ouverte : aucun droit vérifié ici (cas d'utilisation).
"""

from collections.abc import Sequence
from dataclasses import dataclass

from app.application.ports.uow import UnitOfWork
from app.application.purchasing.ports import PurchaseRepository, SupplierRepository
from app.application.shops.ports import PaymentModeRepository
from app.domain.purchasing.payments import SupplierPayment
from app.domain.purchasing.purchase import Purchase
from app.domain.purchasing.rules import PurchaseStatus
from app.domain.purchasing.settlement import oldest_first, supplier_balance
from app.domain.purchasing.supplier import Supplier
from app.domain.shared.money import Money
from app.domain.shops.ids import PaymentModeId


@dataclass(frozen=True, slots=True)
class SupplierAccount:
    supplier: Supplier
    balance: Money


@dataclass(frozen=True, slots=True)
class PaymentLine:
    payment: SupplierPayment
    purchase: Purchase


@dataclass(frozen=True, slots=True)
class SupplierStatement:
    balance: Money
    purchases: list[Purchase]
    """Achats valides du fournisseur, du plus récent au plus ancien (toute période)."""
    payments: list[PaymentLine]
    """Paiements des achats valides, du plus récent au plus ancien (date payée, instant)."""
    mode_names: dict[PaymentModeId, str]


def valid_purchases(purchases: Sequence[Purchase]) -> list[Purchase]:
    return [p for p in purchases if p.status is PurchaseStatus.VALID]


def accounts_of(uow: UnitOfWork) -> list[SupplierAccount]:
    """Tous les fournisseurs (ordre de `list_all`) avec leur reste dû."""
    suppliers = SupplierRepository.within(uow).list_all()
    purchases = PurchaseRepository.within(uow)
    return [
        SupplierAccount(supplier, supplier_balance(purchases.for_supplier(supplier.id)))
        for supplier in suppliers
    ]


def statement_of(uow: UnitOfWork, supplier: Supplier) -> SupplierStatement:
    found = valid_purchases(PurchaseRepository.within(uow).for_supplier(supplier.id))
    newest_first = sorted(found, key=oldest_first, reverse=True)
    lines = [PaymentLine(payment, purchase) for purchase in found for payment in purchase.payments]
    lines.sort(key=lambda line: (line.payment.paid_on, line.payment.recorded_at), reverse=True)
    modes = PaymentModeRepository.within(uow).list_all()
    return SupplierStatement(
        balance=supplier_balance(found),
        purchases=newest_first,
        payments=lines,
        mode_names={mode.id: mode.details.name for mode in modes},
    )
