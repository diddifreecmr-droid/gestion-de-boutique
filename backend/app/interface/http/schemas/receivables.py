"""Réponses du module Créances (specs § 6.3) : montants entiers FCFA, dates ISO, statuts en
codes stables (`open`, `settled`, `cancelled`, `written_off` ; `normal`, `recovery`…).

Textile v2 (T11/T12) : chaque versement porte en plus `collected_by` (nom de l'encaisseur),
`order_note` (note « Commande ») et `sale_number` (vente de la créance) ; le relevé de même.
`CustomerPaymentResponse` : résultat d'un versement réparti.
"""

from datetime import date, datetime

from pydantic import BaseModel


class CustomerRef(BaseModel):
    id: str
    name: str
    phone: str | None
    """`null` : client sans numéro (B11)."""


class InstallmentResponse(BaseModel):
    id: str
    number: str
    paid_on: date
    amount: int
    mode_id: str
    reference: str | None
    nature: str
    status: str
    to_refund: bool
    created_by: str
    received_at: datetime
    cancelled_at: datetime | None
    cancelled_by: str | None
    cancel_reason: str | None
    collected_by: str | None = None
    """Nom de l'encaisseur (compte plateforme) ; absent si non résolu."""
    order_note: str | None = None
    sale_number: str | None = None
    customer_payment_id: str | None = None


class ReminderResponse(BaseModel):
    id: str
    remind_on: date
    note: str | None
    status: str
    alerted_for: date | None


class GuarantorResponse(BaseModel):
    """`id_doc_*` absents (clés omises) hors propriétaire et vendeur responsable (SEC-N06)."""

    id: str
    name: str
    phone: str
    relation: str | None
    id_doc_type: str | None = None
    id_doc_number: str | None = None
    id_doc_photo_id: str | None = None


class WriteOffResponse(BaseModel):
    on: date
    reason: str
    by: str


class ReceivableResponse(BaseModel):
    id: str
    version: int
    customer: CustomerRef
    origin: str
    sale_id: str | None
    sale_number: str | None
    sale_total: int | None
    paid_at_sale: int
    description: str | None
    initial_amount: int
    total_paid: int
    remaining: int
    status: str
    opened_on: date
    seniority_days: int
    seniority_band: str
    last_installment_on: date | None
    responsible_seller_id: str | None
    terms: str | None
    attachment_ids: list[str]
    write_off: WriteOffResponse | None
    cancelled_on: date | None
    manageable: bool
    installments: list[InstallmentResponse]
    reminders: list[ReminderResponse]
    guarantors: list[GuarantorResponse]


class ReceivableSummaryResponse(BaseModel):
    total_due: int
    debtor_count: int
    received_today: int


class ReceivableListResponse(BaseModel):
    summary: ReceivableSummaryResponse
    items: list[ReceivableResponse]


class InstallmentResultResponse(BaseModel):
    installment: InstallmentResponse
    receivable: ReceivableResponse


class InstallmentReceiptResponse(BaseModel):
    shop_name: str
    shop_city: str | None
    shop_phone: str | None
    number: str
    paid_on: date
    customer_name: str
    customer_phone: str | None
    """`null` : client sans numéro (B11)."""
    amount: int
    mode_name: str
    reference: str | None
    nature: str
    cancelled: bool
    total_paid: int
    remaining: int
    settled: bool
    """Mention « Soldé » (reste nul après ce versement)."""
    sale_number: str | None


class StatementLineResponse(BaseModel):
    kind: str
    on: date
    receivable_id: str
    number: str | None
    amount: int
    cancelled: bool
    balance_after: int
    sale_number: str | None = None
    collected_by: str | None = None
    """Encaisseur d'une ligne `installment` (nom)."""
    order_note: str | None = None


class StatementResponse(BaseModel):
    customer: CustomerRef
    total_due: int
    lines: list[StatementLineResponse]


class CustomerPaymentAllocationResponse(BaseModel):
    receivable_id: str
    sale_number: str | None
    installment_id: str
    number: str
    amount: int
    remaining: int
    """Reste de cette créance après la part imputée."""


class CustomerPaymentResponse(BaseModel):
    payment_id: str
    amount: int
    allocations: list[CustomerPaymentAllocationResponse]
    remaining_total: int
    """Reste dû du client (créances En cours) après ce versement."""
    collected_by: str
    """Nom de l'encaisseur."""
    order_note: str | None
