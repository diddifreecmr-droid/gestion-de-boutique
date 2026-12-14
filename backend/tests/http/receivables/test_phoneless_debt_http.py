"""B11 par HTTP, côté créances (creances.md « Ajouter une dette ») : une dette ajoutée pour un
nouveau client **sans numéro** → 201, `customer.phone: null` dans la créance ; le reçu de
versement porte `customer_phone: null` (aucun numéro inventé)."""

from typing import Any

from app.domain.receivables.ids import InstallmentId, ReceivableId
from tests.http.sales.test_sales_http import cash_mode, sold
from tests.http.shops.conftest import Api


def test_debt_for_a_new_customer_without_phone(api: Api) -> None:
    shop, _, _, _ = sold(api)
    owner = shop.owner
    debt: dict[str, Any] = {
        "id": str(ReceivableId.new()),
        "customer": {"id": None, "name": "Awa", "phone": None},
        "amount": 50_000,
        "opened_on": "2026-11-01",
        "description": "pagne wax, cahier",
    }
    created = shop.call("POST", "/receivables", owner, json=debt)
    assert created.status_code == 201, created.text
    assert created.json()["customer"]["phone"] is None
    rid = created.json()["id"]
    payment = {"id": str(InstallmentId.new()), "amount": 20_000, "mode_id": cash_mode(shop)}
    paid = shop.call("POST", f"/receivables/{rid}/installments", owner, json=payment)
    assert paid.status_code == 201, paid.text
    installment = paid.json()["installment"]["id"]
    receipt = shop.call("GET", f"/installments/{installment}/receipt", owner)
    assert receipt.status_code == 200, receipt.text
    assert (receipt.json()["customer_name"], receipt.json()["customer_phone"]) == ("Awa", None)
