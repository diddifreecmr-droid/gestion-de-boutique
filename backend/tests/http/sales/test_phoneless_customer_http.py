"""B11 par HTTP : un nouveau client créé avec une vente à crédit peut n'avoir **aucun numéro**
(nouvelle-vente § 6 ter) → 201, `phone: null` sur la fiche ; un numéro connu réutilise la
fiche (UC-VEN-10) ; deux clients de même nom sans numéro sont deux fiches ; sans nom → 400."""

from typing import Any

from app.domain.sales.ids import SaleId
from tests.http.catalog.test_catalog_http import Shop
from tests.http.purchasing.test_purchasing_http import bought
from tests.http.sales.test_sales_http import cash_mode
from tests.http.shops.conftest import Api


def _credit(shop: Shop, article: dict[str, Any], customer: dict[str, Any]) -> Any:
    body = {
        "id": str(SaleId.new()),
        "kind": "credit",
        "lines": [{"article_id": article["id"], "quantity": "1", "unit_price": 780_000}],
        "payments": [{"mode_id": cash_mode(shop), "amount": 100_000}],
        "customer": customer,
    }
    return shop.call("POST", "/sales", shop.staff["seller"], json=body)


def test_credit_sale_creates_a_customer_without_phone(api: Api) -> None:
    shop, article, _ = bought(api)
    sold = _credit(shop, article, {"name": "Awa", "phone": None})
    assert sold.status_code == 201, sold.text
    customer_id = sold.json()["customer_id"]
    sheet = shop.call("GET", f"/customers/{customer_id}", shop.owner).json()["customer"]
    assert (sheet["name"], sheet["phone"]) == ("Awa", None)
    blank = _credit(shop, article, {"name": "Awa", "phone": "  "})
    assert blank.status_code == 201, blank.text
    assert blank.json()["customer_id"] != customer_id  # même nom, sans numéro : deux fiches
    found = shop.call("GET", "/customers?q=awa", shop.owner).json()["items"]
    assert sorted(c["id"] for c in found) == sorted([customer_id, blank.json()["customer_id"]])


def test_known_phone_reuses_the_customer_and_name_stays_required(api: Api) -> None:
    shop, article, _ = bought(api)
    first = _credit(shop, article, {"name": "Moussa A.", "phone": "690 00 00 00"})
    again = _credit(shop, article, {"name": "Autre nom", "phone": "+237690000000"})
    assert again.status_code == 201, again.text
    assert again.json()["customer_id"] == first.json()["customer_id"]
    nameless = _credit(shop, article, {"phone": None})
    assert nameless.status_code == 400
    assert nameless.json()["error"]["details"] == {"field": "customer"}
