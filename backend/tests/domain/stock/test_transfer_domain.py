"""Agrégat `Transfer` (Motos v2 M4, docs/parcours/deplacements.md) : création, réception en
partie puis complète, annulation, refus explicites."""

from datetime import UTC, datetime
from decimal import Decimal

import pytest

from app.domain.audit.values import AuditAction, Performer
from app.domain.catalog.ids import ArticleId
from app.domain.shared.doc_number import DocNumber, DocType
from app.domain.shared.errors import InvalidStateTransition, ValidationFailed
from app.domain.shared.ids import ShopId, UserId
from app.domain.shared.quantity import Quantity, StockUnit
from app.domain.shops.ids import LocationId
from app.domain.stock.transfer import Transfer, TransferStatus
from app.domain.stock.transfer_events import TransferCancelled, TransferCreated, TransferReceived

NOW = datetime(2026, 12, 14, 9, 0, tzinfo=UTC)
WHO = Performer(UserId.new(), "owner")
GAROUA, NGAOUNDERE = LocationId.new(), LocationId.new()
HJ, KTM = ArticleId.new(), ArticleId.new()


def motos(count: int) -> Quantity:
    return Quantity.of(count, StockUnit.UNIT)


def transfer(lines: list[tuple[ArticleId, Quantity]] | None = None, **kwargs: object) -> Transfer:
    params: dict[str, object] = {
        "shop_id": ShopId.new(),
        "number": DocNumber(DocType.TRANSFER, 1),
        "from_location_id": GAROUA,
        "to_location_id": NGAOUNDERE,
        "quantities": lines if lines is not None else [(HJ, motos(3)), (KTM, motos(2))],
        "note": "  camion de Moussa ",
        "performer": WHO,
        "now": NOW,
    }
    return Transfer.create(**(params | kwargs))  # type: ignore[arg-type]


def test_create_is_in_transit_with_a_journaled_event() -> None:
    created = transfer()
    assert (created.status, created.note, created.total_sent) == (
        TransferStatus.IN_TRANSIT, "camion de Moussa", Decimal(5)
    )  # fmt: skip
    assert [str(line.remaining) for line in created.lines] == ["3", "2"]
    [event] = created.events.pull()
    assert isinstance(event, TransferCreated)
    assert event.action is AuditAction.CREATE
    assert event.summary == "Déplacement créé : T-000001 (5 en route)"


@pytest.mark.parametrize(
    ("kwargs", "field"),
    [
        ({"to_location_id": GAROUA}, "to_location_id"),
        ({"quantities": []}, "lines"),
        ({"quantities": [(HJ, motos(1)), (HJ, motos(2))]}, "lines"),
        ({"quantities": [(HJ, motos(0))]}, "quantity"),
    ],
)
def test_create_refuses_bad_drafts(kwargs: dict[str, object], field: str) -> None:
    with pytest.raises(ValidationFailed) as refused:
        transfer(**kwargs)  # type: ignore[arg-type]
    assert refused.value.details["field"] == field


def test_receive_in_part_then_the_rest() -> None:
    moving = transfer()
    moving.events.pull()
    entered = moving.receive({HJ: motos(2), KTM: motos(0)}, performer=WHO, now=NOW)
    assert entered == {HJ: motos(2)}
    assert (moving.status, moving.total_received, moving.total_remaining) == (
        TransferStatus.PARTIALLY_RECEIVED, Decimal(2), Decimal(3)
    )  # fmt: skip
    [event] = moving.events.pull()
    assert isinstance(event, TransferReceived)
    assert event.summary == "Déplacement reçu en partie : T-000001 (2 reçu(s), 3 reste)"
    moving.receive({HJ: motos(1), KTM: motos(2)}, performer=WHO, now=NOW)
    assert moving.status is TransferStatus.RECEIVED
    assert moving.received_at == NOW
    with pytest.raises(InvalidStateTransition):
        moving.receive({HJ: motos(1)}, performer=WHO, now=NOW)


def test_receive_refuses_more_than_remaining_nothing_and_unknown_models() -> None:
    moving = transfer()
    with pytest.raises(ValidationFailed) as too_many:
        moving.receive({HJ: motos(4)}, performer=WHO, now=NOW)
    assert too_many.value.details["remaining"] == "3"
    with pytest.raises(ValidationFailed, match="Au moins une moto"):
        moving.receive({HJ: motos(0)}, performer=WHO, now=NOW)
    with pytest.raises(ValidationFailed, match="absent"):
        moving.receive({ArticleId.new(): motos(1)}, performer=WHO, now=NOW)
    assert moving.status is TransferStatus.IN_TRANSIT
    assert moving.total_received == 0


def test_cancel_only_while_nothing_is_received() -> None:
    moving = transfer()
    moving.events.pull()
    moving.cancel(performer=WHO, now=NOW, reason=" erreur ")
    assert (moving.status, moving.cancelled_at) == (TransferStatus.CANCELLED, NOW)
    [event] = moving.events.pull()
    assert isinstance(event, TransferCancelled)
    assert (event.sensitive, event.reason) == (True, "erreur")
    partly = transfer()
    partly.receive({HJ: motos(1)}, performer=WHO, now=NOW)
    with pytest.raises(InvalidStateTransition):
        partly.cancel(performer=WHO, now=NOW, reason=None)


def test_number_must_be_a_transfer_number() -> None:
    with pytest.raises(ValueError, match="T-"):
        transfer(number=DocNumber(DocType.INVENTORY, 1))
