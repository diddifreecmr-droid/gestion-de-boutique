"""Présentation des fournisseurs : solde, fiche avec relevé, règlement réparti (T18)."""

from app.application.purchasing.balances import PaymentLine, SupplierAccount, SupplierStatement
from app.application.purchasing.use_cases.manage_suppliers import SupplierSheet
from app.application.purchasing.use_cases.pay_supplier import SupplierPaymentResult
from app.domain.purchasing.purchase import Purchase
from app.interface.http.presenters.purchasing import (
    purchase_response,
    supplier_response,
    totals_response,
)
from app.interface.http.schemas import suppliers as s


def account_response(account: SupplierAccount) -> s.SupplierAccountResponse:
    base = supplier_response(account.supplier)
    return s.SupplierAccountResponse(**base.model_dump(), balance=account.balance.amount)


def _balance(purchase: Purchase) -> s.SupplierPurchaseBalanceResponse:
    return s.SupplierPurchaseBalanceResponse(
        id=str(purchase.id),
        number=str(purchase.number),
        invoice_ref=purchase.details.invoice_ref,
        purchase_date=purchase.details.purchase_date,
        total=purchase.total.amount,
        paid_total=purchase.paid.amount,
        balance=purchase.balance.amount,
    )


def _payment_line(line: PaymentLine, statement: SupplierStatement) -> s.SupplierPaymentLineResponse:
    payment, purchase = line.payment, line.purchase
    return s.SupplierPaymentLineResponse(
        id=str(payment.id),
        paid_on=payment.paid_on,
        amount=payment.amount.amount,
        mode_id=str(payment.mode_id),
        mode_name=statement.mode_names.get(payment.mode_id),
        reference=payment.reference,
        purchase_id=str(purchase.id),
        purchase_number=str(purchase.number),
        invoice_ref=purchase.details.invoice_ref,
        settlement_id=None if payment.settlement_id is None else str(payment.settlement_id),
        recorded_at=payment.recorded_at,
    )


def sheet_response(sheet: SupplierSheet) -> s.SupplierSheetResponse:
    statement = sheet.statement
    return s.SupplierSheetResponse(
        supplier=account_response(SupplierAccount(sheet.supplier, statement.balance)),
        first_day=sheet.first_day,
        last_day=sheet.last_day,
        totals=totals_response(sheet.totals),
        purchases=[purchase_response(view) for view in sheet.purchases],
        balance=statement.balance.amount,
        account=[_balance(purchase) for purchase in statement.purchases],
        payments=[_payment_line(line, statement) for line in statement.payments],
    )


def settlement_response(result: SupplierPaymentResult) -> s.SupplierPaymentResultResponse:
    settlement = result.settlement
    return s.SupplierPaymentResultResponse(
        payment_id=str(settlement.id),
        supplier_id=str(settlement.supplier_id),
        amount=settlement.amount.amount,
        paid_on=settlement.paid_on,
        allocations=[
            s.AllocationResponse(
                purchase_id=str(a.purchase.id),
                purchase_number=str(a.purchase.number),
                invoice_ref=a.purchase.details.invoice_ref,
                amount=a.amount.amount,
                remaining=a.purchase.balance.amount,
            )
            for a in result.allocations
        ],
        remaining_balance=result.remaining_balance.amount,
    )
