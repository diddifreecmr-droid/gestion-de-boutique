"""Catégorie de dépense par défaut « Divers » (Textile v2, T16 ; spec § 5 point 4, § 8).

Une dépense saisie **sans catégorie** est rangée dans « Divers ». Aucune migration : la
catégorie est créée **à la demande**, une fois par boutique, lors de la première dépense sans
catégorie, puis retrouvée par son nom (sans casse). C'est une catégorie ordinaire (UC-DEP-02) :
le propriétaire la voit, la renomme, la désactive, la réordonne.

- Renommée depuis par le propriétaire → une nouvelle « Divers » est créée à la prochaine
  dépense sans catégorie (le nom fait foi, la décision du propriétaire est respectée).
- Désactivée → elle est **réactivée** (journalisé) plutôt que de refuser la dépense : le gérant
  v2 n'a pas d'écran de catégories ; on ne range jamais une dépense dans une catégorie cachée.
"""

from datetime import datetime

from app.application.ports.uow import UnitOfWork
from app.application.shops.ports import ExpenseCategoryRepository
from app.domain.audit.values import Performer
from app.domain.shops.expense_category import ExpenseCategory
from app.domain.shops.values import name_key

DEFAULT_CATEGORY_NAME = "Divers"


def default_category(uow: UnitOfWork, performer: Performer, now: datetime) -> ExpenseCategory:
    """« Divers » de la boutique, active ; créée (ou réactivée) si besoin dans `uow`."""
    categories = ExpenseCategoryRepository.within(uow)
    known = categories.list_all()
    wanted = name_key(DEFAULT_CATEGORY_NAME)
    found = [category for category in known if category.name_key == wanted]
    if len(found) > 1:  # le dépôt garantit l'unicité du nom ; sinon, on ne devine pas
        msg = f"Plusieurs catégories « {DEFAULT_CATEGORY_NAME} » dans la boutique {uow.shop_id}"
        raise RuntimeError(msg)
    if found:
        category = found[0]
        if not category.active:
            category.change(performer=performer, now=now, active=True)
            categories.update(category)
        return category
    category = ExpenseCategory.create(
        uow.shop_id,
        DEFAULT_CATEGORY_NAME,
        display_order=max((c.display_order for c in known), default=0) + 1,
        performer=performer,
        now=now,
    )
    categories.add(category)
    return category
