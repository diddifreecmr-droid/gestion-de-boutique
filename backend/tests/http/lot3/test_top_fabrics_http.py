"""Tissus les plus vendus (`GET /dashboard/top-fabrics`, textile v2 T15 / B9) sur la boutique X
(Textile) : un tissu regroupe ses couleurs (mètres additionnés), un article sans tissu compte
seul, tri par chiffre d'affaires, `limit`, vente signalée exclue ; employé et comptable : 403 ;
`no-store` ; `limit` hors bornes : 400."""

from typing import Any

from tests.http.attachments.conftest import MemoryBench
from tests.http.lot3.test_fabrics_http import DJAMPAR
from tests.http.lot3.world import WX_FIELDS, WX_PRICES, Lot3Shop, textile_shop

PATH = "/dashboard/top-fabrics"


def _meters(article: dict[str, Any], quantity: str, price: int) -> dict[str, Any]:
    return {"article_id": article["id"], "sale_mode": "meter", "quantity": quantity,
            "unit_price": price}  # fmt: skip


type Article = dict[str, Any]


def _stocked_shop(bench: MemoryBench) -> tuple[Lot3Shop, Article, Article, Article]:
    shop = textile_shop(bench)
    red, blue = shop.call("POST", "/articles/fabrics", shop.owner, json=DJAMPAR).json()["items"]
    wax = shop.article(WX_FIELDS, **WX_PRICES)
    for article in (red, blue, wax):
        shop.buy(article, "2", 20_000, unit="PIECE")
    return shop, red, blue, wax


def test_fabrics_group_their_colors_and_lone_articles_stand_alone(bench: MemoryBench) -> None:
    shop, red, blue, wax = _stocked_shop(bench)
    seller = shop.staff["seller"]
    assert shop.sell(seller, _meters(red, "5", 1_500), _meters(wax, "4", 2_500)).status_code == 201
    assert shop.sell(seller, _meters(blue, "2.5", 1_500)).status_code == 201
    flagged = shop.sell(seller, _meters(blue, "10", 1_500))
    assert flagged.status_code == 201, flagged.text
    shop.call("POST", f"/sales/{flagged.json()['id']}/cancel-flag", seller, json={})
    response = shop.call("GET", PATH, shop.owner)
    assert response.status_code == 200, response.text
    assert response.headers["Cache-Control"] == "no-store"
    report = response.json()
    assert (report["period"]["kind"], report["limit"]) == ("today", 5)
    assert report["items"] == [
        {"fabric": "Djampar", "article_id": None, "name": "Djampar", "colors": 2,
         "stock_unit": "METER", "quantity": "7.5", "sold": 11_250},
        {"fabric": None, "article_id": wax["id"], "name": "Wax Fleur de mariage", "colors": 1,
         "stock_unit": "METER", "quantity": "4", "sold": 10_000},
    ]  # fmt: skip
    best = shop.call("GET", f"{PATH}?limit=1", shop.owner).json()
    assert (best["limit"], [i["name"] for i in best["items"]]) == (1, ["Djampar"])
    empty = shop.call("GET", f"{PATH}?period=yesterday", shop.owner).json()
    assert empty["items"] == []


def test_top_fabrics_never_reach_staff_and_bad_queries_fail(bench: MemoryBench) -> None:
    shop = textile_shop(bench)
    for role in ("seller", "accountant"):
        denied = shop.call("GET", PATH, shop.staff[role])
        assert (denied.status_code, denied.json()["error"]["code"]) == (403, "FORBIDDEN")
        assert "sold" not in denied.text
    for query in ("limit=0", "limit=51", "period=custom", "period=decade"):
        assert shop.call("GET", f"{PATH}?{query}", shop.owner).status_code == 400, query
