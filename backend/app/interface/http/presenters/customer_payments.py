"""Présentateur du versement client réparti (textile v2, T11/T12) : parts par créance, reste
de chaque créance après sa part, reste dû total du client, encaisseur."""

from app.application.receivables.use_cases.customer_payment import CustomerPaymentResult
from app.interface.http.schemas import receivables as s


def customer_payment_response(result: CustomerPaymentResult) -> s.CustomerPaymentResponse:
    return s.CustomerPaymentResponse(
        payment_id=str(result.payment.id),
        amount=result.payment.amount.amount,
        allocations=[
            s.CustomerPaymentAllocationResponse(
                receivable_id=str(part.receivable.id),
                sale_number=part.receivable.sale_number,
                installment_id=str(part.installment.id),
                number=str(part.installment.number),
                amount=part.installment.amount.amount,
                remaining=part.remaining.amount,
            )
            for part in result.allocations
        ],
        remaining_total=result.remaining_total.amount,
        collected_by=result.collected_by,
        order_note=result.payment.order_note,
    )
