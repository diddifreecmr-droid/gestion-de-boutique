"""Route du versement client réparti (textile v2, T11/T12 ; spec § 6).

`POST /customers/{id}/payments {amount, mode_id, paid_on?, reference?, order_note?}` : imputé
aux crédits En cours du client, du plus ancien au plus récent (une part = un versement `R-…`
de la créance touchée). Propriétaire et **tout** vendeur (`RECEIVABLE_COLLECT`) ; comptable,
chauffeur : 403. Montant > total dû → 422 `OVERPAYMENT`, rien n'est enregistré ; ≤ 0 → 400.
`X-Captured-At` facultatif (saisie hors-ligne).
"""

from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Depends, Header, status

from app.application.receivables.use_cases.customer_payment import CustomerPaymentCommand
from app.application.security.actor import Actor
from app.domain.sales.ids import CustomerId
from app.domain.shops.ids import PaymentModeId
from app.interface.http.presenters.customer_payments import customer_payment_response
from app.interface.http.routes.expense_inputs import captured_at_of
from app.interface.http.routes.receivables_components import ReceivablesComponents
from app.interface.http.schemas import receivables_requests as q
from app.interface.http.schemas.receivables import CustomerPaymentResponse


def build_customer_payments_router(c: ReceivablesComponents) -> APIRouter:
    router = APIRouter(tags=["receivables"])
    Member = Annotated[Actor, Depends(c.guard.current_actor)]  # noqa: N806

    @router.post(
        "/shops/{shop_id}/customers/{customer_id}/payments", status_code=status.HTTP_201_CREATED
    )
    def record_customer_payment(
        actor: Member,
        customer_id: str,
        body: q.CustomerPaymentRequest,
        x_captured_at: Annotated[datetime | None, Header()] = None,
    ) -> CustomerPaymentResponse:
        command = CustomerPaymentCommand(
            amount=body.amount,
            mode_id=PaymentModeId.parse(body.mode_id),
            paid_on=body.paid_on,
            reference=body.reference,
            order_note=body.order_note,
            captured_at=captured_at_of(x_captured_at),
        )
        result = c.record_customer_payment.execute(actor, CustomerId.parse(customer_id), command)
        return customer_payment_response(result)

    return router
