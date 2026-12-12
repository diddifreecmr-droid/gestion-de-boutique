"""Ventes par vendeur du gérant (`GET /dashboard/sellers`, textile v2 T15 / B9) : une ligne par
vendeur (nom du compte, nombre, vendu, encaissé sur ses ventes), vente signalée et vente annulée
exclues, totaux, tri par montant vendu ; propriétaire seul (vendeur, comptable, chauffeur : 403) ;
`no-store` ; périodes mal formées : 400."""

from typing import Any

from app.domain.sales.ids import SaleId
from tests.http.reporting.conftest import Desk
from tests.http.reporting.scn09 import _sell, stocked, utc

PATH = "/dashboard/sellers"
WEEK = "period=custom&from=2026-11-08&to=2026-11-10"


def _owner_sells(desk: Desk, article: str, price: int) -> str:
    locations = desk.ok("GET", "/locations", desk.owner)["items"]
    garoua = next(loc["id"] for loc in locations if loc["name"] == "Garoua")
    body: dict[str, Any] = {
        "id": str(SaleId.new()),
        "kind": "cash",
        "location_id": garoua,
        "lines": [{"article_id": article, "quantity": "1", "unit_price": price}],
        "payments": [{"mode_id": desk.mode("Espèces"), "amount": price}],
    }
    return str(desk.ok("POST", "/sales", desk.owner, json=body)["id"])


def test_owner_reads_sales_per_seller(desk: Desk) -> None:
    article = stocked(desk)
    desk.at(utc(9, 9))
    _sell(desk, article, 800_000, [("Espèces", 800_000)])
    desk.at(utc(10, 9))
    flagged = _sell(desk, article, 700_000, [("Espèces", 700_000)])
    desk.ok("POST", f"/sales/{flagged}/cancel-flag", desk.staff("seller"), json={})
    cancelled = _sell(desk, article, 900_000, [("Espèces", 900_000)])
    desk.ok("POST", f"/sales/{cancelled}/cancel", desk.owner, json={"reason": "Doublon"})
    _owner_sells(desk, article, 500_000)
    response = desk.call("GET", f"{PATH}?{WEEK}", desk.owner)
    assert response.status_code == 200, response.text
    assert response.headers["Cache-Control"] == "no-store"
    report = response.json()
    assert (report["period"]["kind"], report["period"]["first_day"]) == ("custom", "2026-11-08")
    lines = [(s["name"], s["sales_count"], s["sold"], s["collected"]) for s in report["sellers"]]
    assert lines == [("seller", 1, 800_000, 800_000), ("Moussa", 1, 500_000, 500_000)]
    assert len({s["user_id"] for s in report["sellers"]}) == 2
    assert report["totals"] == {"sales_count": 2, "sold": 1_300_000, "collected": 1_300_000}
    today = desk.ok("GET", PATH, desk.owner)  # vente du vendeur annulée le jour même : zéro
    assert [(s["name"], s["sold"]) for s in today["sellers"]] == [
        ("Moussa", 500_000),
        ("seller", 0),
    ]
    assert today["totals"] == {"sales_count": 1, "sold": 500_000, "collected": 500_000}


def test_sellers_never_reach_other_roles_and_bad_periods_fail(desk: Desk) -> None:
    for role in ("seller", "accountant", "driver"):
        denied = desk.call("GET", PATH, desk.staff(role))
        assert (denied.status_code, denied.json()["error"]["code"]) == (403, "FORBIDDEN")
        assert "sold" not in denied.text
    for query in ("period=custom", "period=decade", "period=today&from=2026-11-01"):
        assert desk.call("GET", f"{PATH}?{query}", desk.owner).status_code == 400, query
    assert desk.ok("GET", PATH, desk.owner) == {
        "period": desk.ok("GET", "/dashboard", desk.owner)["period"],
        "sellers": [],
        "totals": {"sales_count": 0, "sold": 0, "collected": 0},
    }
