"""`lines[].note` (« Détail » de ligne, Prêt-à-porter v2, P3) : texte libre facultatif gardé
tel quel (espaces retirés), rendu dans la vente, son détail et le reçu ; **sans effet** sur le
stock (seule la quantité sort) ; 120 caractères au plus (400 au-delà) ; absent → `null`."""

from decimal import Decimal
from typing import Any

from tests.http.attachments.conftest import MemoryBench
from tests.http.lot3.world import Lot3Shop, apparel_shop


def _robe(shop: Lot3Shop) -> dict[str, Any]:
    robe = shop.article({"name": "Robe pagne"}, base_price=4_500)
    shop.buy(robe, "10", 2_000)
    return robe


def _line(robe: dict[str, Any], **extra: Any) -> dict[str, Any]:
    return {"article_id": robe["id"], "quantity": "3", "unit_price": 4_500, **extra}


def _stock(shop: Lot3Shop) -> Decimal:
    return Decimal(shop.call("GET", "/stock", shop.owner).json()["items"][0]["total"])


def test_line_note_is_kept_shown_and_printed_without_stock_effect(bench: MemoryBench) -> None:
    shop = apparel_shop(bench)
    robe = _robe(shop)
    seller = shop.staff["seller"]
    sold = shop.sell(seller, _line(robe, note="  2 M, 1 L "))
    assert sold.status_code == 201, sold.text
    sale = sold.json()
    assert sale["lines"][0]["note"] == "2 M, 1 L"
    detail = shop.call("GET", f"/sales/{sale['id']}", shop.owner).json()
    assert detail["lines"][0]["note"] == "2 M, 1 L"
    receipt = shop.call("GET", f"/sales/{sale['id']}/receipt", seller).json()
    assert receipt["lines"][0]["note"] == "2 M, 1 L"
    assert _stock(shop) == Decimal(7)  # 10 achetées − 3 vendues : le détail ne compte pas


def test_note_is_optional_and_blank_means_none(bench: MemoryBench) -> None:
    shop = apparel_shop(bench)
    robe = _robe(shop)
    seller = shop.staff["seller"]
    plain = shop.sell(seller, _line(robe))
    blank = shop.sell(seller, _line(robe, note="   "))
    assert plain.status_code == blank.status_code == 201, (plain.text, blank.text)
    assert plain.json()["lines"][0]["note"] is None
    assert blank.json()["lines"][0]["note"] is None


def test_note_longer_than_120_characters_is_refused(bench: MemoryBench) -> None:
    shop = apparel_shop(bench)
    robe = _robe(shop)
    refused = shop.sell(shop.staff["seller"], _line(robe, note="x" * 121))
    assert refused.status_code == 400, refused.text
    assert _stock(shop) == Decimal(10)
