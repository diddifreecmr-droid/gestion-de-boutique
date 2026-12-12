"""`POST /expenses` sans `category_id` → « Divers » (Textile v2, T16 ; B8).

Le `PATCH` garde ses règles : `category_id: null` reste refusé (400).
"""

from tests.http.expenses.conftest import ExpenseShop


def test_post_without_category_files_under_divers(shop: ExpenseShop) -> None:
    before = shop.call("GET", "/expense-categories", shop.owner).json()
    assert "Divers" not in [c["name"] for c in before]
    first = shop.call("POST", "/expenses", shop.owner, json={"amount": 2_000, "description": "Eau"})
    assert first.status_code == 201, first.text
    second = shop.call("POST", "/expenses", shop.owner, json={"amount": 500})
    assert second.status_code == 201, second.text
    divers = shop.category("Divers")
    assert first.json()["category_id"] == second.json()["category_id"] == divers
    after = shop.call("GET", "/expense-categories", shop.owner).json()
    assert [c["name"] for c in after].count("Divers") == 1
    category = next(c for c in after if c["id"] == divers)
    assert (category["is_base"], category["active"], category["requires_description"]) == (
        False, True, False
    )  # fmt: skip
    listed = shop.call("GET", "/expenses", shop.owner).json()
    assert listed["totals"]["amount"] == 2_500
    assert listed["totals"]["by_category"] == [{"category_id": divers, "amount": 2_500, "count": 2}]


def test_patch_still_refuses_null_category(shop: ExpenseShop) -> None:
    created = shop.call("POST", "/expenses", shop.owner, json={"amount": 100}).json()
    patched = shop.call("PATCH", f"/expenses/{created['id']}", shop.owner,
                        json={"version": created["version"], "category_id": None})  # fmt: skip
    assert patched.status_code == 400, patched.text
    fuel = shop.category("Carburant")
    explicit = shop.call("POST", "/expenses", shop.owner, json={"amount": 100, "category_id": fuel})
    assert explicit.json()["category_id"] == fuel
