"""Changer de nom par HTTP (décision du 15/12/2026) : `PATCH /members/{uid}` (`name`),
`PATCH /me`, `PATCH /settings` (`name`) et la propagation du nom de la boutique."""

from typing import Any

from tests.http.shops.conftest import Api, Session

SELLER = "677000002"


def shop_path(opened: dict[str, Any], suffix: str) -> str:
    return f"/shops/{opened['shop']['shop_id']}{suffix}"


def with_seller(api: Api) -> tuple[dict[str, Any], Session, Session, dict[str, Any]]:
    opened = api.open_motos(api.admin())
    owner = api.login("690000001", opened["temporary_pin"])
    locations = api.call("GET", shop_path(opened, "/locations"), owner).json()["items"]
    garoua = next(loc["id"] for loc in locations if loc["name"] == "Garoua")
    body = {"name": "Paul", "phone": SELLER, "role": "seller", "default_location_id": garoua}
    added = api.call("POST", shop_path(opened, "/members"), owner, json=body).json()
    return opened, owner, api.login(SELLER, added["temporary_pin"]), added["member"]


def error(response: Any) -> tuple[int, str, Any]:
    body = response.json()["error"]
    return response.status_code, body["code"], body.get("details")


def test_owner_renames_a_member(api: Api) -> None:
    opened, owner, seller, member = with_seller(api)
    path = shop_path(opened, f"/members/{member['user_id']}")
    renamed = api.call(
        "PATCH", path, owner, json={"version": member["version"], "name": " Paul N. "}
    )
    assert renamed.status_code == 200, renamed.text
    assert renamed.json()["name"] == "Paul N."
    assert renamed.json()["role"] == "seller"
    assert api.call("GET", "/me", seller).json()["name"] == "Paul N."  # nom du compte
    for bad in ("", "   ", "x" * 121):
        status, code, details = error(
            api.call("PATCH", path, owner, json={"version": member["version"], "name": bad})
        )
        assert (status, code, details["field"]) == (400, "VALIDATION_ERROR", "name"), bad
    too_long = api.call(
        "PATCH", path, owner, json={"version": member["version"], "name": "x" * 201}
    )
    assert error(too_long)[:2] == (400, "VALIDATION_ERROR")
    stale = api.call("PATCH", path, owner, json={"version": 99, "name": "Autre"})
    assert error(stale)[:2] == (409, "VERSION_CONFLICT")
    own = shop_path(opened, f"/members/{opened['owner_id']}")
    forbidden = api.call("PATCH", own, seller, json={"version": 1, "name": "Pirate"})
    assert forbidden.status_code == 403


def test_patch_me_renames_the_connected_account(api: Api) -> None:
    opened, _, seller, _ = with_seller(api)
    response = api.call("PATCH", "/me", seller, json={"name": "  Paul Ndjock "})
    assert response.status_code == 200, response.text
    assert response.headers["Cache-Control"] == "no-store"
    body = response.json()
    assert body == api.call("GET", "/me", seller).json()
    assert body["name"] == "Paul Ndjock"
    assert [s["shop_name"] for s in body["shops"]] == ["Motos Garoua"]
    for bad in ({"name": ""}, {"name": "  "}, {"name": "x" * 121}):
        assert error(api.call("PATCH", "/me", seller, json=bad))[:2] == (400, "VALIDATION_ERROR")
    strict = api.call("PATCH", "/me", seller, json={"name": "Paul", "phone": "690000009"})
    assert strict.status_code == 400
    assert api.call("PATCH", "/me", seller, json={}).status_code == 400
    admin = api.call("PATCH", "/me", api.admin(), json={"name": "Admin Plateforme"})
    assert admin.json()["name"] == "Admin Plateforme"
    anonymous = api.client.patch("/api/v1/me", json={"name": "X"})
    assert anonymous.status_code == 401
    assert opened["shop"]["name"] == "Motos Garoua"


def test_owner_renames_the_shop_and_every_view_follows(api: Api) -> None:
    admin = api.admin()
    opened, owner, seller, _ = with_seller(api)
    settings = shop_path(opened, "/settings")
    patched = api.call("PATCH", settings, owner, json={"version": 1, "name": " Motos du Nord "})
    assert patched.status_code == 200, patched.text
    assert patched.json()["header"]["name"] == "Motos du Nord"
    assert patched.json()["version"] == 1  # seul l'en-tête a changé, pas les réglages
    assert api.call("GET", settings, owner).json()["header"]["name"] == "Motos du Nord"
    for who in (owner, seller):
        shops = api.call("GET", "/me", who).json()["shops"]
        assert [s["shop_name"] for s in shops] == ["Motos du Nord"]
    listed = api.call("GET", "/platform/shops", admin).json()
    assert [s["name"] for s in listed] == ["Motos du Nord"]
    one = api.call("GET", f"/platform/shops/{opened['shop']['shop_id']}", admin).json()
    assert one["name"] == "Motos du Nord"
    assert api.call("PATCH", settings, seller, json={"version": 1, "name": "X"}).status_code == 403
    for bad in ("", "   ", "x" * 121, None):
        status, code, details = error(
            api.call("PATCH", settings, owner, json={"version": 1, "name": bad})
        )
        assert (status, code, details["field"]) == (400, "VALIDATION_ERROR", "name"), bad
    stale = api.call("PATCH", settings, owner, json={"version": 9, "name": "Autre"})
    assert error(stale)[:2] == (409, "VERSION_CONFLICT")


def test_shop_name_already_taken_in_the_account_is_409(api: Api) -> None:
    admin = api.admin()
    first = api.open_motos(admin)
    body = {
        "profile_code": "motos",
        "name": "Motos Maroua",
        "city": "Maroua",
        "phone": "222000001",
        "owner": {"name": "Moussa", "phone": "690000001"},
    }
    second = api.call("POST", "/platform/shops", admin, json=body).json()
    owner = api.login("690000001", first["temporary_pin"])
    me = api.call("GET", "/me", owner).json()
    assert {s["shop_name"] for s in me["shops"]} == {"Motos Garoua", "Motos Maroua"}
    taken = api.call(
        "PATCH", shop_path(second, "/settings"), owner, json={"version": 1, "name": "motos GAROUA"}
    )
    assert error(taken)[:2] == (409, "DUPLICATE")
    freed = api.call(
        "PATCH", shop_path(first, "/settings"), owner, json={"version": 1, "name": "Motos Nord"}
    )
    assert freed.status_code == 200
    reused = api.call(
        "PATCH", shop_path(second, "/settings"), owner, json={"version": 1, "name": "Motos Garoua"}
    )
    assert reused.status_code == 200
    names = sorted(s["name"] for s in api.call("GET", "/platform/shops", admin).json())
    assert names == ["Motos Garoua", "Motos Nord"]
