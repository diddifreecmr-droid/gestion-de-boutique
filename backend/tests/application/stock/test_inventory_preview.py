"""T9 (Textile v2) — aperçu d'inventaire « ancien → nouveau » et validation des lignes non
comptées au théorique, sans rien changer au comptage aveugle existant (INV-01 à INV-06)."""

from decimal import Decimal

import pytest

from app.application.security.errors import PermissionDenied
from app.domain.shared.errors import InvalidStateTransition, ValidationFailed
from app.domain.stock.ids import InventoryId
from app.domain.stock.inventory import InventoryStatus
from tests.application.stock.support import StockWorld


def test_preview_shows_old_to_new_without_touching_the_session() -> None:
    world = StockWorld()
    owner, _, seller, hj = world.setup()
    dk = world.moto(owner, model="DK150")
    world.stock_in(owner, hj, "Garoua", 10)
    world.stock_in(owner, dk, "Garoua", 3)
    flow = world.stock_http
    sheet, _ = flow.start_inventory.execute(owner, world.loc(owner, "Garoua"))
    inventory_id = sheet.inventory.id
    preview = flow.preview_inventory.execute(owner, inventory_id, {hj.id: "7", dk.id: Decimal(3)})
    by_article = {line.article_id: line for line in preview.lines}
    hj_line, dk_line = by_article[hj.id], by_article[dk.id]
    assert (str(hj_line.theoretical), str(hj_line.counted), str(hj_line.gap)) == ("10", "7", "-3")
    assert (hj_line.display_name, hj_line.changed) == ("Haojue HJ125-8", True)
    assert (str(dk_line.gap), dk_line.changed) == ("0", False)
    assert (preview.counted_count, preview.changed_count) == (2, 1)
    assert (preview.location_name, preview.version) == ("Garoua", 1)
    # Aucun état changé : la session reste vierge, le théorique reste masqué, le stock intact.
    again = flow.get_inventory.execute(owner, inventory_id)
    assert again.inventory.version == 1
    assert all(line.counted is None for line in again.inventory.lines.values())
    assert all(line.theoretical is None for line in again.inventory.lines.values())
    assert world.matrix_total(owner, hj) == "10"
    with pytest.raises(PermissionDenied):
        flow.preview_inventory.execute(seller, inventory_id, {hj.id: "7"})


def test_preview_reads_current_stock_and_rejects_bad_input() -> None:
    world = StockWorld()
    owner, accountant, _, hj = world.setup()
    world.stock_in(owner, hj, "Garoua", 10)
    flow = world.stock_http
    sheet, _ = flow.start_inventory.execute(accountant, world.loc(owner, "Garoua"))
    inventory_id = sheet.inventory.id
    world.sell(owner, hj, "Garoua", 2)  # le théorique est lu au moment de l'aperçu (Q-17)
    preview = flow.preview_inventory.execute(accountant, inventory_id, {hj.id: "8"})
    assert (str(preview.lines[0].theoretical), preview.changed_count) == ("8", 0)
    with pytest.raises(ValidationFailed) as unknown:
        flow.preview_inventory.execute(accountant, inventory_id, {InventoryId.new(): "1"})  # type: ignore[dict-item]
    assert unknown.value.details["field"] == "counts"
    with pytest.raises(ValidationFailed):
        flow.preview_inventory.execute(accountant, inventory_id, {hj.id: "-1"})
    flow.abandon_inventory.execute(accountant, inventory_id, 1)
    with pytest.raises(InvalidStateTransition):
        flow.preview_inventory.execute(accountant, inventory_id, {hj.id: "8"})


def test_validate_uncounted_rows_as_theoretical_with_one_global_reason() -> None:
    """Parcours v2 : lancer → aperçu → compter les lignes changées seulement → valider."""
    world = StockWorld()
    owner, _, _, hj = world.setup()
    dk = world.moto(owner, model="DK150")
    world.stock_in(owner, hj, "Garoua", 10)
    world.stock_in(owner, dk, "Garoua", 3)
    flow = world.stock_http
    sheet, _ = flow.start_inventory.execute(owner, world.loc(owner, "Garoua"))
    inventory_id = sheet.inventory.id
    flow.counts.execute(owner, inventory_id, {hj.id: "7"}, 1)  # DK150 non compté
    with pytest.raises(ValidationFailed):  # comportement existant inchangé
        flow.validate_inventory.execute(owner, inventory_id, 2, global_reason="Inventaire")
    done = flow.validate_inventory.execute(
        owner, inventory_id, 2, global_reason="Inventaire", uncounted_as_theoretical=True
    )
    assert done.inventory.status is InventoryStatus.VALIDATED
    dk_line, hj_line = done.inventory.lines[dk.id], done.inventory.lines[hj.id]
    assert (str(dk_line.counted), str(dk_line.difference), dk_line.reason) == ("3", "0", None)
    assert (str(hj_line.difference), hj_line.reason) == ("-3", "Inventaire")
    assert len(done.inventory.gaps) == 1
    assert (world.matrix_total(owner, hj), world.matrix_total(owner, dk)) == ("7", "3")
