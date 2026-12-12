"""B3 — Signalement d'annulation (spec textile v2 § 3 T6, § 9) : vendeur sur ses ventes seulement
(autre vendeur → 403), propriétaire partout ; stock et créance intacts ; exclu des totaux de la
liste ; `flagged=True` ; deux fois / vente annulée → 422 ; l'annulation complète reste possible."""

from datetime import date

import pytest

from app.application.audit.use_cases.consult import AuditQuery
from app.application.ports.pagination import PageRequest
from app.application.sales.search import SaleCriteria
from app.application.sales.use_cases.cancel_sale import CancelSaleCommand
from app.application.sales.use_cases.flag_cancel import FlagCancelCommand
from app.application.security.errors import PermissionDenied
from app.domain.sales.values import SaleStatus
from app.domain.shared.errors import InvalidStateTransition
from app.domain.shared.money import Money
from app.domain.shared.roles import Role
from tests.application.sales.test_record_sale import bought


def _flag(world, actor, sale_id, reason=None):  # type: ignore[no-untyped-def]
    return world.sales.flag_cancel.execute(actor, FlagCancelCommand(sale_id=sale_id, reason=reason))


def test_seller_flags_only_his_own_sales_and_figures_leave_stock_alone() -> None:
    world, owner, accountant, seller, hj = bought()
    other = world.member(owner, "677000005", Role.SELLER, "Garoua")
    mine = world.credit(seller, hj, 780_000, 300_000, "LBX123").sale
    theirs = world.cash(other, hj, 760_000).sale
    with pytest.raises(PermissionDenied) as refused:  # vente d'un autre vendeur → 403
        _flag(world, seller, theirs.id)
    assert refused.value.details["permission"] == "SALE_CANCEL_FLAG"
    with pytest.raises(PermissionDenied):  # RG-D03
        _flag(world, accountant, mine.id)
    flagged = _flag(world, seller, mine.id, "client parti").sale
    assert flagged.status is SaleStatus.VALID
    assert flagged.cancel_flag is not None
    assert (flagged.cancel_flag.by, flagged.cancel_flag.reason) == (seller.user_id, "client parti")
    assert world.matrix_total(owner, hj) == "18"  # aucune « Annulation » de stock
    assert (flagged.cancellation, flagged.remaining) == (None, Money(480_000))  # créance intacte
    listing = world.sales.list.execute(owner, SaleCriteria(), PageRequest())
    assert [v.sale.id for v in listing.items] == [theirs.id, mine.id]  # toujours listée
    assert (listing.totals.count, listing.totals.total, listing.totals.paid) == (
        1, Money(760_000), Money(760_000),
    )  # fmt: skip
    own = world.sales.list.execute(seller, SaleCriteria(), PageRequest())
    assert (own.totals.count, own.totals.total) == (0, Money(0))
    only = world.sales.list.execute(owner, SaleCriteria(flagged=True), PageRequest())
    assert [v.sale.id for v in only.items] == [mine.id]
    rest = world.sales.list.execute(owner, SaleCriteria(flagged=False), PageRequest())
    assert [v.sale.id for v in rest.items] == [theirs.id]
    journal = world.journal(world.shop_of(owner), AuditQuery(modules={"sales"}))
    [entry] = [e for e in journal if "signalée annulée" in e.summary]
    assert (entry.sensitive, entry.reason) == (True, "client parti")


def test_owner_flags_any_sale_twice_is_refused_and_cancel_still_works() -> None:
    world, owner, _, seller, hj = bought()
    sale = world.cash(seller, hj, 780_000, "LBX123").sale
    _flag(world, owner, sale.id)
    with pytest.raises(InvalidStateTransition):
        _flag(world, owner, sale.id)
    with pytest.raises(InvalidStateTransition):
        _flag(world, seller, sale.id)
    cancelled = world.sales.cancel.execute(
        owner, CancelSaleCommand(sale_id=sale.id, reason="confirmée")
    ).sale
    assert cancelled.status is SaleStatus.CANCELLED
    assert cancelled.cancel_flag is not None  # le signalement reste visible
    assert world.matrix_total(owner, hj) == "20"
    with pytest.raises(InvalidStateTransition):  # une vente annulée ne se signale plus
        _flag(world, owner, sale.id)
    listing = world.sales.list.execute(owner, SaleCriteria(), PageRequest())
    assert (listing.totals.count, listing.totals.total) == (0, Money(0))  # pas comptée deux fois
    world.at(date(2026, 11, 12))
    past = world.sales.list.execute(owner, SaleCriteria(last_day=date(2026, 11, 11)), PageRequest())
    assert (past.totals.count, past.totals.total) == (0, Money(0))
