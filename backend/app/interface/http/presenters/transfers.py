"""Présentation d'un déplacement de stock (Motos v2 M4) : lieux et modèles nommés."""

from decimal import Decimal

from app.application.stock.use_cases.transfer_views import TransferView
from app.domain.shops.ids import LocationId
from app.interface.http.schemas.transfers import (
    TransferLineResponse,
    TransferPlace,
    TransferResponse,
)


def _count(value: Decimal) -> str:
    """« 3 », « 1.5 » : la somme garde l'écriture des quantités du stock."""
    return str(value.normalize()) if value != 0 else "0"


def _place(view: TransferView, location_id: LocationId) -> TransferPlace:
    return TransferPlace(id=str(location_id), name=view.location_names[location_id])


def transfer_response(view: TransferView) -> TransferResponse:
    transfer = view.transfer
    lines = [
        TransferLineResponse(
            article_id=str(line.article_id),
            display_name=view.article_names[line.article_id],
            stock_unit=line.unit.value,
            sent=str(line.sent),
            received=str(line.received),
            remaining=str(line.remaining),
        )
        for line in transfer.lines
    ]
    return TransferResponse(
        id=str(transfer.id),
        number=str(transfer.number),
        version=transfer.version,
        status=transfer.status.value,
        from_location=_place(view, transfer.from_location_id),
        to_location=_place(view, transfer.to_location_id),
        note=transfer.note,
        author_id=str(transfer.author_id),
        created_at=transfer.created_at,
        received_at=transfer.received_at,
        cancelled_at=transfer.cancelled_at,
        total_sent=_count(transfer.total_sent),
        total_received=_count(transfer.total_received),
        total_remaining=_count(transfer.total_remaining),
        can_cancel=view.can_cancel,
        lines=lines,
    )
