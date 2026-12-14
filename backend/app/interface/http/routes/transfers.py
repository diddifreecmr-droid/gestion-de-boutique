"""Routes des déplacements de stock (Motos v2 M4) sous `/shops/{shop_id}/transfers`.

`GET` (liste : En route d'abord, `?status=` facultatif), `POST` (201, ou 200 au rejeu d'un
`id` connu), `GET /{id}`, `POST /{id}/receive` (`version`, nombre reçu par modèle),
`POST /{id}/cancel` (`version`, motif facultatif). Propriétaire et comptable seulement
(`TRANSFER_READ`, `TRANSFER_WRITE`, `TRANSFER_CANCEL`) ; monté avec le stock (module
`catalog`) : le module `transfers` du profil reste « à venir » (camions, Lot 2).
"""

from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, Depends, Response, status

from app.application.security.actor import Actor
from app.application.stock.use_cases.transfer_create import TransferCommand
from app.domain.catalog.ids import ArticleId
from app.domain.shared.errors import ValidationFailed
from app.domain.shops.ids import LocationId
from app.domain.stock.ids import TransferId
from app.domain.stock.transfer import TransferStatus
from app.interface.http.presenters.transfers import transfer_response
from app.interface.http.routes.stock_components import StockComponents
from app.interface.http.schemas.transfers import (
    TransferCancelRequest,
    TransferCreateRequest,
    TransferListResponse,
    TransferReceiveRequest,
    TransferResponse,
    TransferStatusCode,
)

BASE = "/shops/{shop_id}/transfers"


def build_transfers_router(stock: StockComponents) -> APIRouter:
    router = APIRouter(tags=["stock"])
    Member = Annotated[Actor, Depends(stock.guard.current_actor)]  # noqa: N806

    @router.get(BASE)
    def list_transfers(
        actor: Member, status: TransferStatusCode | None = None
    ) -> TransferListResponse:
        chosen = None if status is None else TransferStatus(status)
        views = stock.list_transfers.execute(actor, chosen)
        return TransferListResponse(items=[transfer_response(view) for view in views])

    @router.post(BASE, status_code=status.HTTP_201_CREATED)
    def create_transfer(
        actor: Member, body: TransferCreateRequest, response: Response
    ) -> TransferResponse:
        command = TransferCommand(
            from_location_id=LocationId.parse(body.from_location_id),
            to_location_id=LocationId.parse(body.to_location_id),
            lines=[(ArticleId.parse(line.article_id), line.quantity) for line in body.lines],
            note=body.note,
            transfer_id=None if body.id is None else TransferId.parse(body.id),
        )
        view, created = stock.create_transfer.execute(actor, command)
        if not created:
            response.status_code = status.HTTP_200_OK
        return transfer_response(view)

    @router.get(BASE + "/{transfer_id}")
    def get_transfer(actor: Member, transfer_id: str) -> TransferResponse:
        return transfer_response(stock.get_transfer.execute(actor, TransferId.parse(transfer_id)))

    @router.post(BASE + "/{transfer_id}/receive")
    def receive_transfer(
        actor: Member, transfer_id: str, body: TransferReceiveRequest
    ) -> TransferResponse:
        received: dict[ArticleId, Decimal] = {}
        for line in body.lines:
            article_id = ArticleId.parse(line.article_id)
            if article_id in received:
                msg = "Un modèle ne figure qu'une fois dans une réception"
                raise ValidationFailed(msg, details={"field": "lines"})
            received[article_id] = line.quantity
        view = stock.receive_transfer.execute(
            actor, TransferId.parse(transfer_id), received, body.version
        )
        return transfer_response(view)

    @router.post(BASE + "/{transfer_id}/cancel")
    def cancel_transfer(
        actor: Member, transfer_id: str, body: TransferCancelRequest
    ) -> TransferResponse:
        ident = TransferId.parse(transfer_id)
        return transfer_response(
            stock.cancel_transfer.execute(actor, ident, body.version, body.reason)
        )

    return router
