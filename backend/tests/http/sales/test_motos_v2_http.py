"""Motos v2 (docs/parcours/motos.md, M3) par HTTP, à côté de la v1 inchangée.

- **Prix libre** (`free_price: true`) : un vendeur vend sous le minimum, accord exigé ou non,
  sans avertissement ni demande de prix ; une demande jointe est refusée (400). Sans le choix,
  la v1 garde son avertissement et sa demande de prix obligatoire.
- **Châssis facultatif** (unique s'il est saisi) : une moto vendue avec sa seule couleur ; le
  même châssis sur une autre vente valide → 409 avec le numéro de la vente.
- **Lieu de réception** d'un arrivage au choix : `location_id` de l'achat, Garoua par défaut ;
  le stock par lieu se lit dans `GET /stock` (une case par lieu).
"""

from decimal import Decimal
from typing import Any

from app.domain.purchasing.ids import PurchaseId
from app.domain.sales.ids import PriceRequestId, SaleId
from tests.http.catalog.test_catalog_http import HJ, Shop
from tests.http.purchasing.test_purchasing_http import bought
from tests.http.sales.test_sales_http import cash_mode
from tests.http.sales.test_sales_returns_http import cash_body, minimum
from tests.http.shops.conftest import Api


def v2_body(article: dict[str, Any], mode: str, total: int, **detail: str) -> dict[str, Any]:
    """Vente v2 Motos : une moto, prix total saisi, couleur et châssis éventuel, prix libre."""
    return {
        "id": str(SaleId.new()),
        "kind": "cash",
        "free_price": True,
        "lines": [
            {
                "article_id": article["id"],
                "quantity": "1",
                "line_total": total,
                "details": [{"color": "Rouge", **detail}],
            }
        ],
        "payments": [{"mode_id": mode, "amount": total}],
    }


def test_free_price_skips_minimum_and_request_v1_unchanged(api: Api) -> None:
    shop, article, _ = bought(api)
    minimum(shop, article)  # minimum 720 000, accord du propriétaire exigé
    seller, mode = shop.staff["seller"], cash_mode(shop)
    v1 = shop.call("POST", "/sales", seller, json=cash_body(article, mode, 700_000))
    assert v1.status_code == 422, v1.text
    error = v1.json()["error"]
    assert (error["code"], error["details"]["request_required"]) == ("PRICE_BELOW_MINIMUM", True)
    free = shop.call("POST", "/sales", seller, json=v2_body(article, mode, 650_000))
    assert free.status_code == 201, free.text
    [line] = free.json()["lines"]
    assert (line["line_total"], free.json()["warnings"]) == (650_000, [])
    joined = v2_body(article, mode, 650_000)
    joined["price_request_id"] = str(PriceRequestId.new())
    refused = shop.call("POST", "/sales", seller, json=joined)
    assert refused.status_code == 400, refused.text
    assert refused.json()["error"]["details"]["field"] == "price_request_id"


def test_v1_warning_kept_without_approval(api: Api) -> None:
    shop, article, _ = bought(api)
    minimum(shop, article, approval=False)
    seller, mode = shop.staff["seller"], cash_mode(shop)
    v1 = shop.call("POST", "/sales", seller, json=cash_body(article, mode, 700_000))
    assert v1.status_code == 201, v1.text
    assert [w["code"] for w in v1.json()["warnings"]] == ["PRICE_BELOW_MINIMUM"]
    free = shop.call("POST", "/sales", seller, json=v2_body(article, mode, 700_000))
    assert (free.status_code, free.json()["warnings"]) == (201, [])


def test_chassis_optional_and_unique_when_entered(api: Api) -> None:
    shop, article, _ = bought(api)
    seller, mode = shop.staff["seller"], cash_mode(shop)
    bare = shop.call("POST", "/sales", seller, json=v2_body(article, mode, 780_000))
    assert bare.status_code == 201, bare.text
    [detail] = bare.json()["lines"][0]["details"]
    assert (detail["color"], detail["chassis_number"]) == ("Rouge", None)
    first = v2_body(article, mode, 780_000, chassis_number="LBX-777")
    assert shop.call("POST", "/sales", seller, json=first).status_code == 201
    again = shop.call(
        "POST", "/sales", seller, json=v2_body(article, mode, 780_000, chassis_number="lbx 777")
    )
    assert again.status_code == 409, again.text
    assert again.json()["error"]["details"]["sale_number"] == "V-000002"


def test_arrival_reception_location_is_chosen(api: Api) -> None:
    shop = Shop(api)
    article = shop.call("POST", "/articles", shop.owner, json=HJ).json()
    locations = shop.call("GET", "/locations", shop.owner).json()["items"]
    by_name = {loc["name"]: loc["id"] for loc in locations}
    for place, quantity in (("Ngaoundéré", "3"), (None, "2")):
        body: dict[str, Any] = {
            "id": str(PurchaseId.new()),
            "lines": [{"article_id": article["id"], "quantity": quantity, "unit_price": 500_000}],
        }
        if place is not None:
            body["location_id"] = by_name[place]
        created = shop.call("POST", "/purchases", shop.owner, json=body)
        assert created.status_code == 201, created.text
    expected = {"Ngaoundéré": Decimal(3), "Garoua": Decimal(2), "Garoua-Boulaï": Decimal(0)}
    [row] = shop.call("GET", "/stock", shop.owner).json()["items"]
    seen = {cell["location_id"]: Decimal(cell["sellable"]) for cell in row["cells"]}
    assert {name: seen[by_name[name]] for name in expected} == expected
