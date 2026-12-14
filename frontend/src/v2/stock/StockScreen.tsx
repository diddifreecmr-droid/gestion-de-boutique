import { useState } from "react";
import { CircleCheck, PackageOpen } from "lucide-react";
import { useLocation } from "react-router";
import { ChoiceChips, EmptyState, SearchField, type ChoiceOption } from "../../shared/ui";
import { HomePending } from "../home/HomePending";
import { useV2Profile } from "../profile/v2ProfileContext";
import { stockSearchLabel } from "../profile/v2Words";
import { recordedText } from "./arrival/arrivalText";
import { recordedArrivalOfState, type RecordedArrival } from "./arrival/recordedArrival";
import { createdArticleOf, type CreatedArticle } from "./createdArticle";
import { recordedInventoryOf } from "./inventory/recordedInventory";
import { RecordedInventoryMessage } from "./inventory/RecordedInventoryMessage";
import { PlaceStock } from "./PlaceStock";
import { StockActions } from "./StockActions";
import { FabricSections, WatchSection } from "./StockSections";
import { visibleLines, type StockFilter } from "./stockLines";
import { useStockMatrix } from "./useStockMatrix";

export type StockScreenRole = "owner" | "seller";

export const FILTER_LABEL = "Afficher";
export const STOCK_OFFLINE = "Connexion nécessaire pour afficher le stock.";
export const STOCK_FAILED = "Stock indisponible";
export const NO_ARTICLE = "Aucun article pour l'instant : « Ajouter un article » crée le premier.";
export const CREATED_TITLE = "Article enregistré";
export const STOCK_ZERO_HINT = "Stock : 0. « Nouvel arrivage » pour ajouter du stock.";
export const REUSED_FABRIC_HINT =
  "Tissu déjà en boutique : la couleur reprend son prix et sa longueur de rouleau. Stock : 0.";

const FILTERS: readonly ChoiceOption<StockFilter>[] = [
  { value: "all", label: "Tous" },
  { value: "low", label: "Stock bas" },
  { value: "out", label: "Rupture" },
];

/** Message de retour du formulaire (Figma S6b) : nom servi par le serveur, stock à 0. */
function CreatedMessage({ created }: { created: CreatedArticle }) {
  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-lg bg-success-soft p-4 text-success-text"
    >
      <CircleCheck aria-hidden="true" className="size-6 shrink-0" />
      <p className="m-0 flex flex-col">
        <span className="text-label font-semibold">{`${CREATED_TITLE} : ${created.name}`}</span>
        <span className="text-body">
          {created.reusedFabric ? REUSED_FABRIC_HINT : STOCK_ZERO_HINT}
        </span>
      </p>
    </div>
  );
}

/** Bandeau « Arrivage enregistré : 3 tissus, 195 m » (étape 4 bis, Figma S4 bis). */
function RecordedMessage({ recorded }: { recorded: RecordedArrival }) {
  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-lg bg-success-soft p-4 text-success-text"
    >
      <CircleCheck aria-hidden="true" className="size-6 shrink-0" />
      <p className="m-0 flex flex-col">
        <span className="text-label font-semibold">
          {recordedText(recorded.fabrics, recorded.meters, recorded.unit)}
        </span>
        <span className="text-body">{`Bon ${recorded.number} · les quantités sont à jour.`}</span>
      </p>
    </div>
  );
}

/**
 * Écran Stock v2 (docs/parcours/stock.md, étape 0) : un seul écran, sans onglets ni chiffres en
 * haut. Gérant : ses trois actions, la recherche et un filtre ; vendeur : la recherche seule, les
 * mêmes quantités, aucun coût (étape 0 bis). « À surveiller » en tête, puis tissus → couleurs ;
 * Motos : stock lu lieu par lieu, liste à plat (`PlaceStock`).
 */
export function StockScreen({ shopId, role }: { shopId: string; role: StockScreenRole }) {
  const owner = role === "owner";
  const profile = useV2Profile();
  const { load, retry } = useStockMatrix(shopId, role);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<StockFilter>("all");
  const state: unknown = useLocation().state;
  const created = createdArticleOf(state);
  const recorded = recordedArrivalOfState(state);
  const inventoried = recordedInventoryOf(state);
  const filtering = query.trim() !== "" || filter !== "all";
  // Motos : le lieu choisi en haut, la recherche dessous, pas de filtre (Figma, motos.md).
  const byPlace = profile.stockByLocation;
  const search = (
    <SearchField
      label={stockSearchLabel(profile)}
      placeholder={profile.searchHint}
      value={query}
      onChange={setQuery}
    />
  );
  return (
    <>
      <h1 className="sr-only">Stock</h1>
      {created !== null && <CreatedMessage created={created} />}
      {recorded !== null && <RecordedMessage recorded={recorded} />}
      {inventoried !== null && <RecordedInventoryMessage recorded={inventoried} />}
      {owner && <StockActions shopId={shopId} />}
      {!byPlace && search}
      {owner && !byPlace && (
        <ChoiceChips
          label={FILTER_LABEL}
          compact
          options={FILTERS}
          value={filter}
          onChange={setFilter}
        />
      )}
      {load.status !== "ready" ? (
        <HomePending
          load={load}
          retry={retry}
          label="Lecture du stock…"
          offlineMessage={STOCK_OFFLINE}
          failedMessage={STOCK_FAILED}
        />
      ) : load.value.length === 0 ? (
        <EmptyState icon={PackageOpen} message={NO_ARTICLE} />
      ) : byPlace ? (
        <PlaceStock
          lines={load.value}
          query={query}
          search={search}
          owner={owner}
          shopId={shopId}
        />
      ) : (
        <>
          {!filtering && <WatchSection lines={load.value} owner={owner} shopId={shopId} />}
          <FabricSections
            lines={visibleLines(load.value, query, filter)}
            owner={owner}
            shopId={shopId}
            query={query}
          />
        </>
      )}
    </>
  );
}
