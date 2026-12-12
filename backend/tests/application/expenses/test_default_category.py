"""Dépense sans catégorie → rangée dans « Divers » (Textile v2, T16 ; B8).

La catégorie « Divers » est créée **à la demande**, une fois par boutique, puis réutilisée ;
c'est une catégorie ordinaire : le propriétaire la voit, la renomme, la désactive. Avec une
catégorie fournie, rien ne change.
"""

from app.application.expenses.default_category import DEFAULT_CATEGORY_NAME
from app.application.expenses.references import ExpenseInput
from app.application.expenses.use_cases.manage_expense_categories import CategoryPatch
from app.application.expenses.use_cases.record_expense import RecordExpenseCommand
from app.application.expenses.views import ExpenseView
from app.domain.audit.values import AuditAction
from tests.application.expenses.support import Shop


def _record_without_category(shop: Shop, amount: int, **extra: object) -> ExpenseView:
    data = ExpenseInput(amount=amount, category_id=None, **extra)  # type: ignore[arg-type]
    view, created = shop.uc.record.execute(shop.owner, RecordExpenseCommand(data=data))
    assert created
    return view


def test_first_expense_without_category_creates_divers_once() -> None:
    shop = Shop()
    names = [c.name for c in shop.uc.categories.list(shop.owner)]
    assert DEFAULT_CATEGORY_NAME not in names
    first = _record_without_category(shop, 3_000, description="Sachets")
    second = _record_without_category(shop, 1_500)  # notes facultatives : pas de description
    divers = shop.category(DEFAULT_CATEGORY_NAME)
    assert first.expense.details.category_id == divers
    assert second.expense.details.category_id == divers
    categories = shop.uc.categories.list(shop.owner)
    assert [c.name for c in categories].count(DEFAULT_CATEGORY_NAME) == 1
    created = next(c for c in categories if c.id == divers)
    assert (created.is_base, created.active, created.requires_description) == (False, True, False)
    assert created.display_order == max(c.display_order for c in categories)
    journal = shop.world.journal(shop.world.shop_of(shop.owner))
    added = [e for e in journal if e.entity.type == "expense_category"]
    assert [(e.action, e.entity.number) for e in added] == [(AuditAction.CONFIGURE, "Divers")]


def test_existing_divers_is_reused_even_renamed_case_and_reactivated() -> None:
    shop = Shop()
    existing, _ = shop.uc.categories.create(shop.owner, "divers")
    shop.uc.categories.update(
        shop.owner, existing.id, CategoryPatch(active=False), existing.version
    )
    view = _record_without_category(shop, 500)
    assert view.expense.details.category_id == existing.id
    reloaded = next(c for c in shop.uc.categories.list(shop.owner) if c.id == existing.id)
    assert reloaded.active, "« Divers » désactivée est réactivée pour accueillir la dépense"
    assert [c.name for c in shop.uc.categories.list(shop.owner)].count("divers") == 1


def test_expense_with_category_is_unchanged() -> None:
    shop = Shop()
    view = shop.record(shop.accountant, 25_000, "Carburant")
    assert view.expense.details.category_id == shop.category("Carburant")
    assert DEFAULT_CATEGORY_NAME not in [c.name for c in shop.uc.categories.list(shop.owner)]
