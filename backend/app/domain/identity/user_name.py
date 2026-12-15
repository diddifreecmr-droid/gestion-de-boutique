"""Nom d'un compte (`User.name`) : règle commune et changement de nom (décision du 15/12/2026).

Extrait de `user.py` (limite de 200 lignes) comme `status.py`. Le nom est celui du **compte**
(plateforme) : le changer le change partout où la personne apparaît, dans toutes ses
boutiques. `UserNameMixin` ne déclare aucun champ : ceux-ci sont ceux de la dataclass `User`.
"""

from datetime import datetime

from app.domain.identity.events import IdentityEvents, UserRenamed
from app.domain.shared.errors import ValidationFailed
from app.domain.shared.ids import UserId

NAME_MAX_LENGTH = 120


def clean_user_name(value: object) -> str:
    """Nom sans espaces autour, de 1 à 120 caractères ; `ValidationFailed` (champ `name`)."""
    name = value.strip() if isinstance(value, str) else ""
    if not name or len(name) > NAME_MAX_LENGTH:
        msg = f"Nom obligatoire, {NAME_MAX_LENGTH} caractères au plus"
        raise ValidationFailed(msg, details={"field": "name", "max_length": NAME_MAX_LENGTH})
    return name


class UserNameMixin:
    """Changement de nom de `User` ; attributs fournis par la dataclass."""

    id: UserId
    name: str
    events: IdentityEvents

    def rename(self, name: str, now: datetime, by: UserId | None = None) -> bool:
        """Nouveau nom ; `False` s'il ne change pas. `by` : le propriétaire qui renomme."""
        new_name = clean_user_name(name)
        if new_name == self.name:
            return False
        old_name, self.name = self.name, new_name
        self.events.record(
            UserRenamed(
                user_id=self.id,
                occurred_at=now,
                old_name=old_name,
                new_name=new_name,
                by=None if by == self.id else by,
            )
        )
        return True
