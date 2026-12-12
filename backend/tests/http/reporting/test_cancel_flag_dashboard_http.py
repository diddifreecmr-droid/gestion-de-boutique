"""B3 — Tableau de bord : une vente signalée annulée sort de Vendu / Encaissé / marge, de la
série et des Coûts et marges ; le bloc `cancel_flags` la compte (nombre, montant) ; l'accueil
du vendeur suit ; la créance d'une vente à crédit signalée reste due."""

from tests.http.reporting.conftest import Desk
from tests.http.reporting.scn09 import _sell, stocked, utc
from tests.http.reporting.test_scn09_http import figures

WEEK = "period=custom&from=2026-11-08&to=2026-11-10"


def test_flagged_sale_leaves_the_figures_and_fills_the_block(desk: Desk) -> None:
    article = stocked(desk)
    desk.at(utc(10, 9))
    kept = _sell(desk, article, 800_000, [("Espèces", 800_000)])
    flagged = _sell(desk, article, 700_000, [("Espèces", 700_000)])
    before = figures(desk.ok("GET", "/dashboard", desk.owner))
    assert (before["sales"], before["collected"], before["margin"]) == (
        1_500_000,
        1_500_000,
        400_000,
    )
    seller = desk.ok("GET", "/home", desk.staff("seller"))["seller"]
    assert (seller["sales_count"], seller["sales_amount"]) == (2, 1_500_000)
    desk.ok("POST", f"/sales/{flagged}/cancel-flag", desk.staff("seller"), json={})
    today = desk.ok("GET", "/dashboard", desk.owner)
    after = figures(today)
    assert (after["sales"], after["sales_count"], after["collected"]) == (800_000, 1, 800_000)
    assert (after["margin"], after["margin_wac"]) == (250_000, 270_000)
    assert today["cancel_flags"] == {"count": 1, "amount": 700_000}
    seller = desk.ok("GET", "/home", desk.staff("seller"))["seller"]
    assert (seller["sales_count"], seller["sales_amount"]) == (1, 800_000)
    week = desk.ok("GET", f"/dashboard?{WEEK}", desk.owner)
    assert [p["sales"] for p in week["series"]["points"]] == [0, 0, 800_000]
    assert week["cancel_flags"] == {"count": 1, "amount": 700_000}
    margins = desk.ok("GET", f"/dashboard/margins?{WEEK}", desk.owner)
    assert margins["totals"]["revenue"] == 800_000
    desk.ok("POST", f"/sales/{kept}/cancel", desk.owner, json={"reason": "Erreur"})
    assert desk.ok("GET", "/dashboard", desk.owner)["cancel_flags"] == {
        "count": 1,
        "amount": 700_000,
    }
    assert figures(desk.ok("GET", "/dashboard", desk.owner))["sales"] == 0
