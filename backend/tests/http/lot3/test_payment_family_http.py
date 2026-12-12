"""B1 (textile v2) par HTTP : `family` servi sur `/payment-modes` (création et modification
facultatives, valeur inconnue → 400) et filtre `GET /sales?payment_family=` (boutique Textile)."""

from typing import Any

from app.domain.sales.ids import SaleId
from tests.http.attachments.conftest import MemoryBench
from tests.http.lot3.world import WX_FIELDS, WX_PRICES, Lot3Shop, textile_shop


def _modes(shop: Lot3Shop) -> dict[str, dict[str, Any]]:
    return {m["name"]: m for m in shop.call("GET", "/payment-modes", shop.owner).json()}


def _sell(shop: Lot3Shop, wax: dict[str, Any], mode: str, price: int) -> str:
    line = {"article_id": wax["id"], "quantity": "1", "unit_price": price}
    payments = [{"mode_id": _modes(shop)[mode]["id"], "amount": price}]
    body = {"id": str(SaleId.new()), "kind": "cash", "lines": [line], "payments": payments}
    sold = shop.call("POST", "/sales", shop.staff["seller"], json=body)
    assert sold.status_code == 201, sold.text
    return str(sold.json()["id"])


def test_payment_modes_serve_their_family(bench: MemoryBench) -> None:
    shop = textile_shop(bench)
    families = {name: mode["family"] for name, mode in _modes(shop).items()}
    assert families == {
        "Espèces": "cash",
        "Orange Money": "mobile_money",
        "MTN Mobile Money": "mobile_money",
        "Mobile Money": "mobile_money",
        "Virement": "other",
        "Chèque": "other",
        "Autre": "other",
    }
    wave = shop.call("POST", "/payment-modes", shop.owner, json={"name": "Wave"})
    assert (wave.status_code, wave.json()["family"]) == (201, "other")
    body = {"name": "Express Union Mobile", "family": "mobile_money"}
    eu = shop.call("POST", "/payment-modes", shop.owner, json=body)
    assert eu.json()["family"] == "mobile_money"
    patch = {"version": wave.json()["version"], "family": "mobile_money"}
    patched = shop.call("PATCH", f"/payment-modes/{wave.json()['id']}", shop.owner, json=patch)
    assert (patched.status_code, patched.json()["family"]) == (200, "mobile_money")
    bad = shop.call("POST", "/payment-modes", shop.owner, json={"name": "X", "family": "crypto"})
    assert bad.status_code == 400  # validation de requête du projet : 400


def test_sales_filter_by_payment_family(bench: MemoryBench) -> None:
    shop = textile_shop(bench)
    wax = shop.article(WX_FIELDS, **WX_PRICES)
    shop.buy(wax, "10", 11_000, unit="PIECE")
    cash = _sell(shop, wax, "Espèces", 13_000)
    orange = _sell(shop, wax, "Orange Money", 13_100)
    momo = _sell(shop, wax, "Mobile Money", 13_200)
    every = shop.call("GET", "/sales", shop.owner).json()
    assert {s["id"] for s in every["items"]} == {cash, orange, momo}
    mobile = shop.call("GET", "/sales?payment_family=mobile_money", shop.owner)
    assert mobile.status_code == 200, mobile.text
    assert {s["id"] for s in mobile.json()["items"]} == {orange, momo}
    shown = {p["mode_id"] for s in mobile.json()["items"] for p in s["payments"]}
    assert shown == {_modes(shop)["Orange Money"]["id"], _modes(shop)["Mobile Money"]["id"]}
    bad = shop.call("GET", "/sales?payment_family=crypto", shop.owner)
    assert bad.status_code == 400  # validation de requête du projet : 400
