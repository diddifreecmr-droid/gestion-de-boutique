"""`User.rename` (décision du 15/12/2026) : nom du compte, règle commune, événement journalisé."""

from datetime import UTC, datetime

import pytest

from app.application.audit.identity_events import identity_record
from app.domain.audit.values import AuditAction, FieldChange
from app.domain.identity.events import UserRenamed
from app.domain.identity.phone import PhoneNumber
from app.domain.identity.user import NAME_MAX_LENGTH, User
from app.domain.shared.errors import ValidationFailed
from app.domain.shared.ids import UserId

NOW = datetime(2026, 12, 15, 9, 0, tzinfo=UTC)


def new_user() -> User:
    return User.register(phone=PhoneNumber.parse("677001122"), name="Awa", secret_hash="h")


def test_rename_trims_and_records_old_and_new_names() -> None:
    user, owner = new_user(), UserId.new()
    assert user.rename("  Awa Bello ", NOW, by=owner)
    assert user.name == "Awa Bello"
    (event,) = user.events.pull()
    assert isinstance(event, UserRenamed)
    assert (event.old_name, event.new_name, event.by) == ("Awa", "Awa Bello", owner)
    record = identity_record(event, lambda _: "owner")
    assert record.action is AuditAction.UPDATE
    assert record.changes == (FieldChange("name", "Awa", "Awa Bello"),)
    assert record.performer.user_id == owner


def test_same_name_changes_nothing_and_self_rename_has_no_third_party() -> None:
    user = new_user()
    assert not user.rename(" Awa ", NOW)
    assert not len(user.events)
    assert user.rename("Awa B.", NOW, by=user.id)
    (event,) = user.events.pull()
    assert isinstance(event, UserRenamed)
    assert event.by is None  # renommé par lui-même : journal de toutes ses boutiques


@pytest.mark.parametrize("bad", ["", "   ", "x" * (NAME_MAX_LENGTH + 1)])
def test_empty_or_too_long_name_is_refused_on_field_name(bad: str) -> None:
    user = new_user()
    with pytest.raises(ValidationFailed) as caught:
        user.rename(bad, NOW)
    assert caught.value.details["field"] == "name"
    assert user.name == "Awa"
    assert not len(user.events)
