"""Signalement d'annulation par le vendeur (textile v2, B3 ; spec § 3 T6, § 11 décision 1) :
la vente garde son statut `valid`, son stock et sa créance, mais porte un `cancel_flag` ;
une seconde fois ou sur une vente annulée → `InvalidStateTransition` ; journal sensible."""

import pytest

from app.domain.audit.values import AuditAction
from app.domain.sales.cancel_flag import CancelFlag, flag_cancelled
from app.domain.sales.events import SaleCancelFlagged
from app.domain.sales.values import SaleKind, SaleStatus
from app.domain.shared.errors import InvalidStateTransition
from tests.domain.sales.test_sale_domain import NOW, WHO, moto_line, paid, sale


def _recorded() -> object:
    cash = sale(SaleKind.CASH, moto_line(), paid(780_000), customer=False)
    cash.record(performer=WHO, below_minimum=False)
    cash.events.pull()
    return cash


def test_flag_keeps_the_sale_valid_and_journals_a_sensitive_update() -> None:
    cash = _recorded()
    flag_cancelled(cash, reason="  client parti  ", performer=WHO, now=NOW)
    assert cash.cancel_flag == CancelFlag(at=NOW, by=WHO.user_id, reason="client parti")
    assert cash.status is SaleStatus.VALID  # ni stock ni créance touchés
    assert cash.cancellation is None
    [event] = cash.events.pull()
    assert isinstance(event, SaleCancelFlagged)
    assert (event.action, event.sensitive) == (AuditAction.UPDATE, True)
    assert event.reason == "client parti"
    assert event.summary == "Vente V-000001 signalée annulée"


def test_reason_is_optional_and_blank_becomes_none() -> None:
    cash = _recorded()
    flag_cancelled(cash, reason="   ", performer=WHO, now=NOW)
    assert cash.cancel_flag is not None
    assert cash.cancel_flag.reason is None
    assert cash.events.pull()[0].reason is None


def test_flagging_twice_or_a_cancelled_sale_is_refused() -> None:
    cash = _recorded()
    flag_cancelled(cash, reason=None, performer=WHO, now=NOW)
    with pytest.raises(InvalidStateTransition) as twice:
        flag_cancelled(cash, reason=None, performer=WHO, now=NOW)
    assert twice.value.details == {"status": "valid", "cancel_flag": "flagged"}
    cancelled = _recorded()
    cancelled.cancel("doublon", refund_payments=False, performer=WHO, now=NOW)
    with pytest.raises(InvalidStateTransition):
        flag_cancelled(cancelled, reason=None, performer=WHO, now=NOW)
    assert cancelled.cancel_flag is None
