"""`POST /customers/{id}/payments` (T11/T12) : un vendeur encaisse le crédit d'un client vendu
par un autre vendeur ; réponse (parts, reste par créance, reste total, encaisseur) ; fiche et
relevé du gérant enrichis (`collected_by`, `order_note`, `sale_number`) ; `OVERPAYMENT` 422
sans trace ; montant nul 400 ; comptable et chauffeur 403 ; client inconnu 404."""

from typing import Any

from app.domain.sales.ids import CustomerId
from tests.http.sales.test_sales_http import cash_mode, credit_body, sold
from tests.http.shops.conftest import Api


def _second_seller(shop: Any) -> Any:
    places = shop.call("GET", "/locations", shop.owner).json()["items"]
    garoua = next(place["id"] for place in places if place["name"] == "Garoua")  # point de vente
    added = shop.call("POST", "/members", shop.owner, json={
        "name": "Awa", "phone": "677000099", "role": "seller", "default_location_id": garoua,
    })  # fmt: skip
    assert added.status_code == 201, added.text
    return shop.api.login("677000099", added.json()["temporary_pin"])


def test_any_seller_splits_a_payment_from_the_oldest_credit(api: Api) -> None:
    shop, article, first, seller = sold(api)  # V-000001 : reste 480 000
    mode, customer = cash_mode(shop), first["customer_id"]
    body = credit_body(article, mode)
    body["lines"][0]["details"][0]["chassis_number"] = "LBX124"  # autre moto, même client
    second = shop.call("POST", "/sales", seller, json=body)
    assert second.status_code == 201, second.text  # V-000002 : reste 480 000
    other = _second_seller(shop)
    body = {"amount": 500_000, "mode_id": mode, "order_note": " robe de mariage "}
    paid = shop.call("POST", f"/customers/{customer}/payments", other, json=body)
    assert paid.status_code == 201, paid.text
    result = paid.json()
    parts = [
        (a["sale_number"], a["number"], a["amount"], a["remaining"]) for a in result["allocations"]
    ]
    assert parts == [
        ("V-000001", "R-000001", 480_000, 0),
        ("V-000002", "R-000002", 20_000, 460_000),
    ]
    assert (result["amount"], result["remaining_total"], result["collected_by"]) == (
        500_000, 460_000, "Awa",
    )  # fmt: skip
    assert result["order_note"] == "robe de mariage"
    assert result["allocations"][0]["receivable_id"] == first["receivable"]["id"]
    sheet = shop.call("GET", f"/receivables/{first['receivable']['id']}", shop.owner).json()
    [part] = sheet["installments"]
    assert (sheet["status"], part["collected_by"], part["order_note"], part["sale_number"]) == (
        "settled", "Awa", "robe de mariage", "V-000001",
    )  # fmt: skip
    assert part["customer_payment_id"] == result["payment_id"]
    statement = shop.call("GET", f"/customers/{customer}/statement", shop.owner).json()
    paid_lines = [line for line in statement["lines"] if line["kind"] == "installment"]
    shown = [(line["sale_number"], line["collected_by"], line["order_note"]) for line in paid_lines]
    assert shown == [("V-000001", "Awa", "robe de mariage"), ("V-000002", "Awa", "robe de mariage")]
    assert statement["total_due"] == 460_000
    listed = shop.call("GET", "/receivables", shop.owner).json()["items"]
    assert {i["installments"][0]["collected_by"] for i in listed} == {"Awa"}


def test_refusals_leave_no_trace(api: Api) -> None:
    shop, _, sale, seller = sold(api)
    mode, customer = cash_mode(shop), sale["customer_id"]
    path = f"/customers/{customer}/payments"
    too_much = shop.call("POST", path, seller, json={"amount": 480_001, "mode_id": mode})
    assert too_much.status_code == 422, too_much.text
    assert too_much.json()["error"]["code"] == "OVERPAYMENT"
    assert too_much.json()["error"]["details"] == {"remaining": 480_000, "amount": 480_001}
    zero = shop.call("POST", path, seller, json={"amount": 0, "mode_id": mode})
    assert (zero.status_code, zero.json()["error"]["code"]) == (400, "INVALID_AMOUNT")
    unknown = {"amount": 1_000, "mode_id": mode, "note": "x"}
    assert shop.call("POST", path, seller, json=unknown).status_code == 400  # champ inconnu
    for who in (shop.staff["accountant"], shop.staff["driver"]):
        refused = shop.call("POST", path, who, json={"amount": 1_000, "mode_id": mode})
        assert (refused.status_code, refused.json()["error"]["code"]) == (403, "FORBIDDEN")
    missing = shop.call(
        "POST", f"/customers/{CustomerId.new()}/payments", seller,
        json={"amount": 1_000, "mode_id": mode},
    )  # fmt: skip
    assert missing.status_code == 404
    sheet = shop.call("GET", f"/receivables/{sale['receivable']['id']}", shop.owner).json()
    assert sheet["installments"] == []  # rien d'enregistré
    ok = shop.call("POST", path, seller, json={"amount": 1_000, "mode_id": mode})
    assert ok.status_code == 201, ok.text
    assert ok.json()["allocations"][0]["number"] == "R-000001"  # aucun numéro consommé
