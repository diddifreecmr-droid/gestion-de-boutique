"""T9 (Textile v2) — Aperçu d'inventaire « ancien → nouveau » **sans toucher à la session**.

L'inventaire v1 est aveugle (INV-01 : le théorique n'existe pas dans l'agrégat avant la
validation). L'écran v2 affiche au contraire les quantités actuelles, modifiables, puis confirme
les lignes changées. Cet aperçu est donc **sans état** : il lit la session (lieu, unités) et le
**stock vendable actuel** du lieu (`stock_level`, comme la validation, Q-17) pour les articles
transmis, et renvoie théorique, compté et écart. Rien n'est écrit : ni comptage, ni version.

Quantités actuelles de tous les articles d'un lieu : `GET /stock?location_id=…` (matrice,
`STOCK_READ`), une colonne `sellable` par article — l'écran v2 s'en sert pour pré-remplir.
"""

from collections.abc import Mapping
from dataclasses import dataclass
from decimal import Decimal

from app.application.ports.uow import UnitOfWorkFactory
from app.application.security.actor import Actor
from app.application.security.policy import Policy
from app.application.shops.context import actor_shop
from app.application.shops.ports import LocationRepository
from app.application.stock.ports import InventoryRepository, StockLevelRepository
from app.application.stock.reading import all_articles
from app.application.stock.use_cases.inventories import PERMISSION
from app.domain.catalog.ids import ArticleId
from app.domain.shared.doc_number import DocNumber
from app.domain.shared.errors import InvalidStateTransition, ValidationFailed
from app.domain.shared.quantity import Quantity, StockUnit
from app.domain.shops.ids import LocationId
from app.domain.stock.ids import InventoryId
from app.domain.stock.inventory import Inventory, InventoryStatus

type PreviewCounts = Mapping[ArticleId, Decimal | str]


@dataclass(frozen=True, slots=True, kw_only=True)
class PreviewLine:
    article_id: ArticleId
    display_name: str
    unit: StockUnit
    theoretical: Quantity
    counted: Quantity

    @property
    def gap(self) -> Quantity:
        return self.counted - self.theoretical

    @property
    def changed(self) -> bool:
        return self.gap.value != 0


@dataclass(frozen=True, slots=True, kw_only=True)
class InventoryPreview:
    inventory_id: InventoryId
    number: DocNumber
    version: int
    location_id: LocationId
    location_name: str
    lines: list[PreviewLine]

    @property
    def counted_count(self) -> int:
        return len(self.lines)

    @property
    def changed_count(self) -> int:
        return sum(1 for line in self.lines if line.changed)


def _require_open(inventory: Inventory) -> None:
    if inventory.status is not InventoryStatus.IN_PROGRESS:
        msg = "Impossible de prévisualiser un inventaire qui n'est plus en cours"
        raise InvalidStateTransition(msg, details={"status": inventory.status.value})


def _require_known(inventory: Inventory, counts: PreviewCounts) -> None:
    unknown = sorted(str(aid) for aid in counts if aid not in inventory.lines)
    if unknown:
        msg = "Article absent de cet inventaire"
        raise ValidationFailed(msg, details={"field": "counts", "articles": unknown})


class PreviewInventory:
    def __init__(self, uow_factory: UnitOfWorkFactory, policy: Policy) -> None:
        self._uow_factory = uow_factory
        self._policy = policy

    def execute(
        self, actor: Actor, inventory_id: InventoryId, counts: PreviewCounts
    ) -> InventoryPreview:
        self._policy.require(actor, PERMISSION)
        with self._uow_factory(actor_shop(actor)) as uow:
            inventory = InventoryRepository.within(uow).get(inventory_id)
            _require_open(inventory)
            _require_known(inventory, counts)
            location = LocationRepository.within(uow).get(inventory.location_id)
            names = {article.id: article.display_name for article in all_articles(uow)}
            levels = StockLevelRepository.within(uow)
            lines = []
            for article_id, value in counts.items():
                unit = inventory.lines[article_id].unit
                level = levels.find_level(article_id, inventory.location_id)
                lines.append(
                    PreviewLine(
                        article_id=article_id,
                        display_name=names.get(article_id, "?"),
                        unit=unit,
                        theoretical=Quantity.zero(unit) if level is None else level.sellable,
                        counted=Quantity.of(value, unit).require_non_negative("quantity"),
                    )
                )
        lines.sort(key=lambda line: (line.display_name, line.article_id))
        return InventoryPreview(
            inventory_id=inventory.id,
            number=inventory.number,
            version=inventory.version,
            location_id=inventory.location_id,
            location_name=location.name,
            lines=lines,
        )
