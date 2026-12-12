"""Présentation de l'aperçu d'inventaire (T9) : quantités seulement, jamais de coûts."""

from app.application.stock.use_cases.inventory_preview import InventoryPreview, PreviewLine
from app.interface.http.schemas.inventory_preview import (
    InventoryPreviewResponse,
    PreviewLineResponse,
)


def _line(line: PreviewLine) -> PreviewLineResponse:
    return PreviewLineResponse(
        article_id=str(line.article_id),
        display_name=line.display_name,
        stock_unit=line.unit.value,
        theoretical=str(line.theoretical),
        counted=str(line.counted),
        gap=str(line.gap),
        changed=line.changed,
    )


def preview_response(preview: InventoryPreview) -> InventoryPreviewResponse:
    return InventoryPreviewResponse(
        inventory_id=str(preview.inventory_id),
        number=str(preview.number),
        version=preview.version,
        location_id=str(preview.location_id),
        location_name=preview.location_name,
        counted_count=preview.counted_count,
        changed_count=preview.changed_count,
        lines=[_line(line) for line in preview.lines],
    )
