"""T18 — `POST /suppliers/{id}/payments` : le propriétaire paie (201, réparti du plus ancien
arrivage), vendeur et comptable 403, dépassement 422 `OVERPAYMENT`, montant ≤ 0 → 400 ;
`balance` sur `GET /suppliers` et la fiche (achats avec versé et reste, paiements)."""

from typing import Any

from tests.http.catalog.test_catalog_http import HJ, Shop
from tests.http.shops.conftest import Api


def _arrivals(shop: Shop) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    accountant = shop.staff["accountant"]
    article = shop.call("POST", "/articles", shop.owner, json=HJ).json()
    supplier = shop.call("POST", "/suppliers", accountant, json={"name": "Haojue Douala"}).json()
    purchases = []
    for on, price, ref in (("2026-11-10", 500_000, "F-2"), ("2026-11-08", 300_000, "F-1")):
        body = {
            "lines": [{"article_id": article["id"], "quantity": "1", "unit_price": price}],
            "supplier_id": supplier["id"], "purchase_date": on, "invoice_ref": ref,
            "confirm_price_gap": True,
        }  # fmt: skip
        created = shop.call("POST", "/purchases", accountant, json=body)
        assert created.status_code == 201, created.text
        purchases.append(created.json())
    return supplier, purchases


def test_owner_pays_a_supplier_and_balances_follow(api: Api) -> None:
    shop = Shop(api)
    supplier, (second, first) = _arrivals(shop)
    path = f"/suppliers/{supplier['id']}"
    listed = shop.call("GET", "/suppliers", shop.staff["accountant"]).json()["items"]
    assert [(s["name"], s["balance"]) for s in listed] == [("Haojue Douala", 800_000)]
    mode = shop.call("GET", "/payment-modes", shop.owner).json()[0]["id"]
    body = {"amount": 450_000, "mode_id": mode, "reference": "virement 3", "note": "novembre"}
    paid = shop.call("POST", f"{path}/payments", shop.owner, json=body)
    assert paid.status_code == 201, paid.text
    result = paid.json()
    assert [(a["invoice_ref"], a["amount"], a["remaining"]) for a in result["allocations"]] == [
        ("F-1", 300_000, 0),
        ("F-2", 150_000, 350_000),
    ]
    assert (result["remaining_balance"], result["amount"], result["supplier_id"]) == (
        350_000,
        450_000,
        supplier["id"],
    )
    sheet = shop.call("GET", f"{path}?from=2026-11-01&to=2026-11-30", shop.owner).json()
    assert (sheet["balance"], sheet["supplier"]["balance"]) == (350_000, 350_000)
    account = [
        (p["invoice_ref"], p["total"], p["paid_total"], p["balance"]) for p in sheet["account"]
    ]
    assert account == [
        ("F-2", 500_000, 150_000, 350_000),
        ("F-1", 300_000, 300_000, 0),
    ]  # fmt: skip
    assert {(p["invoice_ref"], p["amount"], p["reference"]) for p in sheet["payments"]} == {
        ("F-1", 300_000, "virement 3"),
        ("F-2", 150_000, "virement 3"),
    }
    assert {p["settlement_id"] for p in sheet["payments"]} == {result["payment_id"]}
    assert all(p["mode_name"] for p in sheet["payments"])
    stored = shop.call("GET", f"/purchases/{first['id']}", shop.owner).json()
    assert (stored["payment_status"], stored["payments"][0]["amount"]) == ("paid", 300_000)
    assert shop.call("GET", f"/purchases/{second['id']}", shop.owner).json()["balance"] == 350_000


def test_rights_and_refusals(api: Api) -> None:
    shop = Shop(api)
    supplier, _ = _arrivals(shop)
    path = f"/suppliers/{supplier['id']}/payments"
    mode = shop.call("GET", "/payment-modes", shop.owner).json()[0]["id"]
    body = {"amount": 1_000, "mode_id": mode}
    for role in ("seller", "accountant", "driver"):
        assert shop.call("POST", path, shop.staff[role], json=body).status_code == 403
    over = shop.call("POST", path, shop.owner, json={**body, "amount": 800_001})
    assert (over.status_code, over.json()["error"]["code"]) == (422, "OVERPAYMENT")
    assert over.json()["error"]["details"]["remaining"] == 800_000
    for amount in (0, -1):
        assert (
            shop.call("POST", path, shop.owner, json={**body, "amount": amount}).status_code == 400
        )
    future = shop.call("POST", path, shop.owner, json={**body, "paid_on": "2099-01-01"})
    assert (future.status_code, future.json()["error"]["code"]) == (422, "DATE_OUT_OF_RANGE")
    assert shop.call("GET", "/suppliers", shop.owner).json()["items"][0]["balance"] == 800_000
    ghost = shop.call("POST", "/suppliers/01a1b2c3-0000-7000-8000-000000000000/payments",
                      shop.owner, json=body)  # fmt: skip
    assert ghost.status_code == 404
