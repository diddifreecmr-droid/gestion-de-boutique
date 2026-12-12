"""`POST /inventories/{id}/preview` (T9, Textile v2) : ancien → nouveau avant validation,
propriétaire et comptable seulement, session intacte ; `uncounted_as_theoretical` à la
validation. Le comptage aveugle existant (`test_stock_http.py`) ne change pas."""

from tests.http.catalog.test_catalog_http import _keys
from tests.http.shops.conftest import Api
from tests.http.stock.test_stock_http import stocked


def test_preview_then_partial_counts_then_validate(api: Api) -> None:
    shop, article, ids = stocked(api)  # 2 HJ125-8 à Garoua
    other = shop.call("POST", "/articles", shop.owner, json={"fields": {
        "brand": "Haojue", "model": "DK150", "engine_cc": 150}}).json()  # fmt: skip
    started = shop.call("POST", "/inventories", shop.owner, json={"location_id": ids["Garoua"]})
    assert started.status_code == 201, started.text
    path = f"/inventories/{started.json()['id']}"
    body = {"counts": [{"article_id": article["id"], "quantity": "1"}]}
    assert shop.call("POST", f"{path}/preview", shop.staff["seller"], json=body).status_code == 403
    assert shop.call("POST", f"{path}/preview", shop.staff["driver"], json=body).status_code == 403
    preview = shop.call("POST", f"{path}/preview", shop.staff["accountant"], json=body)
    assert preview.status_code == 200, preview.text
    found = preview.json()
    assert (found["counted_count"], found["changed_count"], found["version"]) == (1, 1, 1)
    line = found["lines"][0]
    assert (line["article_id"], line["display_name"], line["stock_unit"]) == (
        article["id"], "Haojue HJ125-8", "UNIT")  # fmt: skip
    assert (line["theoretical"], line["counted"], line["gap"], line["changed"]) == (
        "2", "1", "-1", True)  # fmt: skip
    sheet = shop.call("GET", path, shop.owner).json()
    assert (sheet["version"], sheet["counted_lines"]) == (1, 0)  # l'aperçu n'a rien écrit
    assert "theoretical" not in _keys(sheet)  # INV-01 toujours vrai pour la session
    bad = shop.call("POST", f"{path}/preview", shop.owner, json={"counts": [
        {"article_id": article["id"], "quantity": None}]})  # fmt: skip
    assert bad.status_code == 400  # quantité obligatoire dans l'aperçu
    counts = {"version": 1, "counts": [{"article_id": article["id"], "counted": "1"}]}
    assert shop.call("PUT", f"{path}/counts", shop.owner, json=counts).status_code == 200
    blocked = shop.call("POST", f"{path}/validate", shop.owner, json={
        "version": 2, "global_reason": "Inventaire"})  # fmt: skip
    assert blocked.status_code == 400  # DK150 non compté : règle existante
    assert blocked.json()["error"]["details"]["articles"] == [other["id"]]
    done = shop.call("POST", f"{path}/validate", shop.owner, json={
        "version": 2, "global_reason": "Inventaire", "uncounted_as_theoretical": True})  # fmt: skip
    assert done.status_code == 200, done.text
    lines = {line["article_id"]: line for line in done.json()["lines"]}
    assert (lines[other["id"]]["counted"], lines[other["id"]]["difference"]) == ("0", "0")
    assert (lines[article["id"]]["difference"], lines[article["id"]]["reason"]) == (
        "-1", "Inventaire")  # fmt: skip
    assert done.json()["gap_count"] == 1
    gone = shop.call("POST", f"{path}/preview", shop.owner, json=body)
    assert gone.status_code == 422  # plus en cours (INVALID_STATE_TRANSITION)
