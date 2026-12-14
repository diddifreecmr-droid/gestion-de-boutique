"""Déplacements de stock (Motos v2 M4, docs/parcours/deplacements.md) par les cas d'usage :
départ immédiat, réception en partie puis complète, annulation, droits, journal."""

from datetime import timedelta
from decimal import Decimal

import pytest

from app.application.audit.ports import AuditLog, AuditQuery
from app.application.ports.pagination import PageRequest
from app.application.security.actor import Actor
from app.application.security.errors import PermissionDenied
from app.application.stock.ports import StockLevelRepository
from app.application.stock.use_cases.transfer_create import TransferCommand
from app.application.stock.use_cases.transfer_views import TransferView
from app.domain.catalog.article import Article
from app.domain.shared.errors import InvalidStateTransition, ValidationFailed, VersionConflict
from app.domain.stock.errors import StockInsufficient
from app.domain.stock.ids import TransferId
from app.domain.stock.transfer import TransferStatus
from app.domain.stock.values import MovementType
from tests.application.stock.support import StockWorld


def balance(world: StockWorld, actor: Actor, article: Article, where: str) -> Decimal:
    with world.core.shop_uow_factory(world.shop_of(actor)) as uow:
        level = StockLevelRepository.within(uow).find_level(article.id, world.loc(actor, where))
    return Decimal(0) if level is None else level.sellable.value


def send(
    world: StockWorld, actor: Actor, article: Article, count: int | str, **kwargs: object
) -> TransferView:
    command = TransferCommand(
        from_location_id=world.loc(actor, "Garoua"),
        to_location_id=world.loc(actor, "Ngaoundéré"),
        lines=[(article.id, str(count))],
        **kwargs,  # type: ignore[arg-type]
    )
    view, _ = world.stock_http.create_transfer.execute(actor, command)
    return view


def test_stock_leaves_at_once_then_enters_in_part_then_fully() -> None:
    world = StockWorld()
    owner, accountant, _, hj = world.setup()
    world.stock_in(owner, hj, "Garoua", 5)
    created = send(world, accountant, hj, 3, note="camion de Moussa")
    moving = created.transfer
    assert (str(moving.number), moving.status, created.can_cancel) == (
        "T-000001", TransferStatus.IN_TRANSIT, True
    )  # fmt: skip
    garoua, ngaoundere = (
        balance(world, owner, hj, "Garoua"),
        balance(world, owner, hj, "Ngaoundéré"),
    )
    assert (garoua, ngaoundere) == (Decimal(2), Decimal(0))
    receive = world.stock_http.receive_transfer
    partly = receive.execute(accountant, moving.id, {hj.id: "2"}, moving.version)
    assert partly.transfer.status is TransferStatus.PARTIALLY_RECEIVED
    assert balance(world, owner, hj, "Ngaoundéré") == 2
    with pytest.raises(VersionConflict):
        receive.execute(owner, moving.id, {hj.id: "1"}, moving.version)
    done = receive.execute(owner, moving.id, {hj.id: "1"}, partly.transfer.version)
    assert done.transfer.status is TransferStatus.RECEIVED
    assert balance(world, owner, hj, "Ngaoundéré") == 3
    types = [m.type for m in world.movements(owner, hj)]
    assert types.count(MovementType.TRANSFER_OUT) == 1
    assert types.count(MovementType.TRANSFER_IN) == 2
    assert world.matrix_total(owner, hj) == "5"


def test_cannot_send_more_than_the_origin_stock_nor_to_the_same_place() -> None:
    world = StockWorld()
    owner, _, _, hj = world.setup()
    world.stock_in(owner, hj, "Garoua", 2)
    with pytest.raises(StockInsufficient):
        send(world, owner, hj, 3)
    with pytest.raises(ValidationFailed) as same:
        world.stock_http.create_transfer.execute(owner, TransferCommand(
            from_location_id=world.loc(owner, "Garoua"), to_location_id=world.loc(owner, "Garoua"),
            lines=[(hj.id, "1")]))  # fmt: skip
    assert same.value.details["field"] == "to_location_id"
    assert world.stock_http.list_transfers.execute(owner) == []
    assert balance(world, owner, hj, "Garoua") == 2


def test_replay_list_order_and_cancel() -> None:
    world = StockWorld()
    owner, _, _, hj = world.setup()
    world.stock_in(owner, hj, "Garoua", 5)
    ident = TransferId.new()
    first = send(world, owner, hj, 1, transfer_id=ident)
    replay, created = world.stock_http.create_transfer.execute(owner, TransferCommand(
        from_location_id=world.loc(owner, "Garoua"), to_location_id=world.loc(owner, "Ngaoundéré"),
        lines=[(hj.id, "1")], transfer_id=ident))  # fmt: skip
    assert (created, replay.transfer.number) == (False, first.transfer.number)
    second = send(world, owner, hj, 2)
    world.stock_http.receive_transfer.execute(
        owner, first.transfer.id, {hj.id: "1"}, first.transfer.version
    )
    listed = world.stock_http.list_transfers.execute(owner)
    assert [v.transfer.id for v in listed] == [second.transfer.id, first.transfer.id]
    cancelled = world.stock_http.cancel_transfer.execute(
        owner, second.transfer.id, second.transfer.version, "erreur"
    )
    assert cancelled.transfer.status is TransferStatus.CANCELLED
    assert balance(world, owner, hj, "Garoua") == 4
    with pytest.raises(InvalidStateTransition):
        world.stock_http.cancel_transfer.execute(
            owner, first.transfer.id, first.transfer.version + 1
        )
    with world.core.shop_uow_factory(world.shop_of(owner)) as uow:
        found = AuditLog.within(uow).search(AuditQuery(entity_type="transfer"), PageRequest())
    actions = sorted(entry.action.value for entry in found.items)
    assert actions == ["cancel", "create", "create", "validate"]


def test_rights_seller_refused_accountant_cancels_own_same_day_only() -> None:
    world = StockWorld()
    owner, accountant, seller, hj = world.setup()
    world.stock_in(owner, hj, "Garoua", 5)
    with pytest.raises(PermissionDenied):
        send(world, seller, hj, 1)
    with pytest.raises(PermissionDenied):
        world.stock_http.list_transfers.execute(seller)
    by_owner = send(world, owner, hj, 1).transfer
    mine = send(world, accountant, hj, 1).transfer
    cancel = world.stock_http.cancel_transfer
    assert world.stock_http.get_transfer.execute(accountant, by_owner.id).can_cancel is False
    with pytest.raises(PermissionDenied):
        cancel.execute(accountant, by_owner.id, by_owner.version)
    world.clock.advance(timedelta(days=1))
    assert world.stock_http.get_transfer.execute(accountant, mine.id).can_cancel is False
    with pytest.raises(InvalidStateTransition):
        cancel.execute(accountant, mine.id, mine.version)
    assert cancel.execute(owner, mine.id, mine.version).transfer.status is TransferStatus.CANCELLED
