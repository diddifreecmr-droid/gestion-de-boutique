"""B3 — `POST /sales/{id}/cancel-flag` : vendeur sur ses ventes (autre vendeur → 403 `FORBIDDEN`),
propriétaire partout ; `cancel_flag` dans les réponses (liste et détail) ; `?flagged=true` ;
totaux de la liste sans la vente signalée ; deux fois → 422 ; motif facultatif (`{}`)."""

from tests.http.sales.test_sales_http import leaked, sold
from tests.http.shops.conftest import Api

PHONE_2 = "+237677000099"


def test_seller_flags_his_sale_only_and_figures_exclude_it(api: Api) -> None:
    shop, _article, sale, seller = sold(api)
    added = shop.call("POST", "/members", shop.owner, json={"name": "Vendeur 2", "phone": PHONE_2,
                      "role": "seller", "default_location_id": sale["location_id"]})  # fmt: skip
    other = api.login(PHONE_2, added.json()["temporary_pin"])
    path = f"/sales/{sale['id']}/cancel-flag"
    refused = shop.call("POST", path, other, json={"reason": "pas la mienne"})
    assert (refused.status_code, refused.json()["error"]["code"]) == (403, "FORBIDDEN")
    for role in ("accountant", "driver"):
        assert shop.call("POST", path, shop.staff[role], json={}).status_code == 403
    assert shop.call("POST", path, seller, json={"reason": "x" * 501}).status_code == 400
    flagged = shop.call("POST", path, seller, json={"reason": "client parti"})
    assert flagged.status_code == 200, flagged.text
    body = flagged.json()
    assert (body["status"], body["cancellation"], body["editable"]) == ("valid", None, False)
    assert body["cancel_flag"]["reason"] == "client parti"
    assert body["cancel_flag"]["flagged_by"] == sale["seller_id"]
    assert body["receivable"] == {"id": sale["id"], "remaining": 480_000}  # créance intacte
    assert leaked(body) == []  # vue du vendeur : toujours sans coût
    stock = shop.call("GET", "/stock", shop.owner).json()
    assert [int(float(row["total"])) for row in stock["items"]] == [19]  # rien ne revient
    listing = shop.call("GET", "/sales", shop.owner).json()
    assert [s["cancel_flag"] is not None for s in listing["items"]] == [True]
    assert listing["totals"] == {"count": 0, "total": 0, "paid": 0}
    only = shop.call("GET", "/sales?flagged=true", shop.owner).json()
    assert [s["id"] for s in only["items"]] == [sale["id"]]
    assert shop.call("GET", "/sales?flagged=false", shop.owner).json()["items"] == []
    detail = shop.call("GET", f"/sales/{sale['id']}", seller).json()
    assert detail["cancel_flag"]["flagged_at"] == body["cancel_flag"]["flagged_at"]
    again = shop.call("POST", path, shop.owner, json={})
    assert (again.status_code, again.json()["error"]["code"]) == (422, "INVALID_STATE_TRANSITION")
    journal = shop.call("GET", "/audit?action=update", shop.owner).json()["items"]
    [entry] = [e for e in journal if "signalée annulée" in e["summary"]]
    assert (entry["sensitive"], entry["reason"]) == (True, "client parti")


def test_owner_flags_without_reason_then_cancels_for_real(api: Api) -> None:
    shop, _, sale, _ = sold(api)
    path = f"/sales/{sale['id']}"
    body = shop.call("POST", f"{path}/cancel-flag", shop.owner, json={}).json()
    assert body["cancel_flag"]["reason"] is None
    done = shop.call("POST", f"{path}/cancel", shop.owner, json={"reason": "confirmée"})
    assert (done.status_code, done.json()["status"]) == (200, "cancelled")
    assert done.json()["cancel_flag"] is not None
    refused = shop.call("POST", f"{path}/cancel-flag", shop.owner, json={})
    assert refused.json()["error"]["code"] == "INVALID_STATE_TRANSITION"
    totals = shop.call("GET", "/sales", shop.owner).json()["totals"]
    assert totals == {"count": 0, "total": 0, "paid": 0}  # ni comptée, ni déduite deux fois
