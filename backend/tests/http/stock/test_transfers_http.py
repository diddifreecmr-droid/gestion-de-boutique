"""Déplacements de stock par HTTP (Motos v2 M4) : création Garoua → Ngaoundéré (le stock part
tout de suite), réception en partie, stock par lieu dans `GET /stock`, refus et droits
(propriétaire et comptable seulement), rejeu idempotent, journal."""

from typing import Any

from app.domain.stock.ids import TransferId
from tests.http.catalog.test_catalog_http import Shop
from tests.http.shops.conftest import Api
from tests.http.stock.test_stock_http import stocked


def cell(shop: Shop, article: dict[str, Any], location_id: str) -> str:
    rows = shop.call("GET", "/stock", shop.owner).json()["items"]
    row = next(r for r in rows if r["article_id"] == article["id"])
    found = next(c for c in row["cells"] if c["location_id"] == location_id)
    return str(found["sellable"])


def body(article: dict[str, Any], ids: dict[str, str], count: str, **extra: Any) -> dict[str, Any]:
    return {
        "from_location_id": ids["Garoua"],
        "to_location_id": ids["Ngaoundéré"],
        "lines": [{"article_id": article["id"], "quantity": count}],
        **extra,
    }


def test_create_then_receive_in_part_moves_stock_by_location(api: Api) -> None:
    shop, article, ids = stocked(api)  # 2 motos à Garoua
    accountant = shop.staff["accountant"]
    ident = str(TransferId.new())
    first = body(article, ids, "2", id=ident, note="camion de Moussa")
    created = shop.call("POST", "/transfers", accountant, json=first)
    assert created.status_code == 201, created.text
    moving = created.json()
    assert (moving["number"], moving["status"], moving["total_sent"]) == (
        "T-000001", "in_transit", "2"
    )  # fmt: skip
    assert (moving["from_location"]["name"], moving["to_location"]["name"]) == (
        "Garoua", "Ngaoundéré"
    )  # fmt: skip
    assert moving["lines"][0]["display_name"]
    assert moving["can_cancel"] is True
    replay = shop.call("POST", "/transfers", accountant, json=body(article, ids, "2", id=ident))
    assert (replay.status_code, replay.json()["id"]) == (200, ident)
    assert (cell(shop, article, ids["Garoua"]), cell(shop, article, ids["Ngaoundéré"])) == (
        "0", "0"
    )  # fmt: skip
    received = shop.call("POST", f"/transfers/{ident}/receive", shop.owner, json={
        "version": moving["version"], "lines": [{"article_id": article["id"], "quantity": "1"}],
    })  # fmt: skip
    assert received.status_code == 200, received.text
    part = received.json()
    assert (part["status"], part["total_received"], part["total_remaining"]) == (
        "partially_received", "1", "1"
    )  # fmt: skip
    assert part["can_cancel"] is False
    assert cell(shop, article, ids["Ngaoundéré"]) == "1"
    listed = shop.call("GET", "/transfers", accountant).json()["items"]
    assert [t["id"] for t in listed] == [ident]
    only = shop.call("GET", "/transfers", accountant, params={"status": "in_transit"}).json()
    assert only["items"] == []
    journal = shop.call("GET", f"/audit/entities/transfer/{ident}", shop.owner).json()
    assert sorted(e["action"] for e in journal["items"]) == ["create", "validate"]


def test_refusals_are_explicit_and_nothing_moves(api: Api) -> None:
    shop, article, ids = stocked(api)
    too_many = shop.call("POST", "/transfers", shop.owner, json=body(article, ids, "3"))
    assert too_many.status_code == 422, too_many.text
    assert too_many.json()["error"]["code"] == "STOCK_INSUFFICIENT"
    same = {**body(article, ids, "1"), "to_location_id": ids["Garoua"]}
    refused = shop.call("POST", "/transfers", shop.owner, json=same)
    assert refused.status_code == 400, refused.text
    empty = shop.call(
        "POST", "/transfers", shop.owner, json={**body(article, ids, "1"), "lines": []}
    )
    assert empty.status_code == 400
    assert cell(shop, article, ids["Garoua"]) == "2"
    created = shop.call("POST", "/transfers", shop.owner, json=body(article, ids, "1")).json()
    over = shop.call("POST", f"/transfers/{created['id']}/receive", shop.owner, json={
        "version": created["version"], "lines": [{"article_id": article["id"], "quantity": "2"}],
    })  # fmt: skip
    assert over.status_code == 400, over.text
    stale = shop.call("POST", f"/transfers/{created['id']}/cancel", shop.owner,
                      json={"version": created["version"] + 1})  # fmt: skip
    assert stale.status_code == 409
    cancelled = shop.call("POST", f"/transfers/{created['id']}/cancel", shop.owner,
                          json={"version": created["version"], "reason": "erreur"})  # fmt: skip
    assert cancelled.json()["status"] == "cancelled"
    assert cell(shop, article, ids["Garoua"]) == "2"


def test_seller_and_driver_have_no_access(api: Api) -> None:
    shop, article, ids = stocked(api)
    for role in ("seller", "driver"):
        who = shop.staff[role]
        assert shop.call("GET", "/transfers", who).status_code == 403
        posted = shop.call("POST", "/transfers", who, json=body(article, ids, "1"))
        assert posted.status_code == 403
    assert cell(shop, article, ids["Garoua"]) == "2"
