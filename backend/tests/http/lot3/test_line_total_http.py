"""`POST /sales` avec `lines[].line_total` (Textile v2, T3) : total gardé tel quel (10 000 F pour
3 m), `unit_price` dérivé et `line_total_entered` exposés, reçu au total saisi, `PATCH` par le
total ; 400 sans prix ni total, ou discordants ; le chemin `unit_price` ne change pas."""

from typing import Any

from app.domain.sales.ids import SaleId
from tests.http.attachments.conftest import MemoryBench
from tests.http.lot3.world import WX_FIELDS, WX_PRICES, Lot3Shop, textile_shop


def _wax_shop(bench: MemoryBench) -> tuple[Lot3Shop, dict[str, Any]]:
    shop = textile_shop(bench)
    wax = shop.article(WX_FIELDS, **WX_PRICES)
    shop.buy(wax, "10", 11_000, unit="PIECE")  # 54,9 m, CMP 2 004
    return shop, wax


def _sale(shop: Lot3Shop, wax: dict[str, Any], paid: int, **price: int) -> dict[str, Any]:
    line = {"article_id": wax["id"], "sale_mode": "meter", "quantity": "3", **price}
    payments = [{"mode_id": shop.cash_mode(), "amount": paid}] if paid else []
    return {"id": str(SaleId.new()), "kind": "cash", "lines": [line], "payments": payments}


def test_entered_total_is_kept_exactly_over_http(bench: MemoryBench) -> None:
    shop, wax = _wax_shop(bench)
    seller = shop.staff["seller"]
    sold = shop.call("POST", "/sales", seller, json=_sale(shop, wax, 10_000, line_total=10_000))
    assert sold.status_code == 201, sold.text
    sale = sold.json()
    [line] = sale["lines"]
    assert (line["unit_price"], line["line_total"], line["line_total_entered"]) == (
        3_333,
        10_000,
        True,
    )
    assert (sale["total"], sale["paid"]) == (10_000, 10_000)
    receipt = shop.call("GET", f"/sales/{sale['id']}/receipt", seller).json()
    assert (receipt["lines"][0]["line_total"], receipt["lines"][0]["unit_price"]) == (10_000, 3_333)
    owner_line = shop.call("GET", f"/sales/{sale['id']}", shop.owner).json()["lines"][0]
    assert owner_line["margin"] == 10_000 - 3 * 2_004
    patch = {
        "version": 1,
        "reason": "prix négocié",
        "lines": [{"line_total": 9_000}],
        "payments": [{"mode_id": shop.cash_mode(), "amount": 9_000}],
    }
    changed = shop.call("PATCH", f"/sales/{sale['id']}", shop.owner, json=patch)
    assert changed.status_code == 200, changed.text
    [patched] = changed.json()["lines"]
    assert (patched["unit_price"], patched["line_total"], patched["line_total_entered"]) == (
        3_000,
        9_000,
        True,
    )


def test_unit_price_path_unchanged_and_bad_prices_refused(bench: MemoryBench) -> None:
    shop, wax = _wax_shop(bench)
    seller = shop.staff["seller"]
    priced = shop.call("POST", "/sales", seller, json=_sale(shop, wax, 9_999, unit_price=3_333))
    assert priced.status_code == 201, priced.text
    [line] = priced.json()["lines"]
    assert (line["line_total"], line["line_total_entered"]) == (9_999, False)
    neither = shop.call("POST", "/sales", seller, json=_sale(shop, wax, 0))
    assert neither.status_code == 400, neither.text
    assert neither.json()["error"]["details"]["field"] == "lines.unit_price"
    body = _sale(shop, wax, 10_000, unit_price=3_333, line_total=10_000)
    discordant = shop.call("POST", "/sales", seller, json=body)
    assert discordant.status_code == 400, discordant.text
    error = discordant.json()["error"]
    assert (error["code"], error["details"]["field"]) == ("VALIDATION_ERROR", "lines.line_total")
