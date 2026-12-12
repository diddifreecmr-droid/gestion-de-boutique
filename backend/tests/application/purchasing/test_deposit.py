"""T8 — Arrivage avec prix du lot et acompte à la création : `line_total` exact via le
résolveur, `payments[]` notés dans la même transaction (règle de UC-ACH-06), `Overpayment`
annule tout l'achat (numéro, stock), mode de paiement inconnu → 404."""

from datetime import date

import pytest

from app.application.purchasing.resolver import LineInput, PaymentInput, PurchaseInput
from app.application.purchasing.use_cases.record_purchase import RecordPurchaseCommand
from app.application.purchasing.views import PurchaseView
from app.application.security.actor import Actor
from app.domain.catalog.article import Article
from app.domain.purchasing.errors import Overpayment
from app.domain.purchasing.payments import PaymentStatus
from app.domain.shared.errors import NotFound, ValidationFailed
from app.domain.shops.ids import PaymentModeId
from tests.application.purchasing.support import PurchasingWorld
from tests.application.purchasing.test_payments_suppliers import cash

ON = date(2026, 11, 10)


def arrival(
    world: PurchasingWorld,
    actor: Actor,
    article: Article,
    *,
    unit_price: int | None = None,
    line_total: int | None = None,
    deposits: tuple[PaymentInput, ...] = (),
) -> tuple[PurchaseView, bool]:
    line = LineInput(
        article_id=article.id, quantity=3, unit_price=unit_price, line_total=line_total
    )
    data = PurchaseInput(
        lines=(line,), purchase_date=ON, location_id=world.loc(actor, "Garoua"), payments=deposits
    )
    return world.purchasing.record.execute(actor, RecordPurchaseCommand(data=data))


def test_lot_price_and_deposit_recorded_together() -> None:
    world = PurchasingWorld()
    owner, accountant, _, hj = world.setup()
    world.at(ON)
    mode = cash(world, owner)
    deposit = PaymentInput(amount=150_000, mode_id=mode, reference="reçu 12")
    view, created = arrival(world, accountant, hj, line_total=400_000, deposits=(deposit,))
    bought = view.purchase
    assert created
    [line] = bought.costed
    assert (line.total.amount, line.line.unit_price.amount, line.unit_cost.amount) == (
        400_000,
        133_333,
        133_333,
    )
    assert (bought.total.amount, bought.paid.amount, bought.balance.amount) == (
        400_000,
        150_000,
        250_000,
    )
    assert bought.payment_status is PaymentStatus.PARTIALLY_PAID
    [payment] = bought.payments
    assert (payment.paid_on, payment.reference, payment.mode_id) == (ON, "reçu 12", mode)
    stored = world.purchasing.get.execute(owner, bought.id).purchase
    assert stored.payments == bought.payments
    assert stored.details.lines[0].line_total is not None


def test_overpaid_deposit_records_nothing() -> None:
    world = PurchasingWorld()
    owner, accountant, _, hj = world.setup()
    world.at(ON)
    too_much = PaymentInput(amount=400_001, mode_id=cash(world, owner))
    with pytest.raises(Overpayment):
        arrival(world, accountant, hj, line_total=400_000, deposits=(too_much,))
    assert world.matrix_total(owner, hj) == "0"
    view, _ = arrival(world, accountant, hj, unit_price=1)
    assert str(view.purchase.number) == "A-000001"  # aucun numéro consommé


def test_unknown_mode_and_missing_price_are_refused() -> None:
    world = PurchasingWorld()
    owner, _, _, hj = world.setup()
    world.at(ON)
    ghost = PaymentInput(amount=1, mode_id=PaymentModeId.new())
    with pytest.raises(NotFound):
        arrival(world, owner, hj, unit_price=100, deposits=(ghost,))
    with pytest.raises(ValidationFailed) as refused:
        arrival(world, owner, hj)
    assert refused.value.details["field"] == "lines.unit_price"
