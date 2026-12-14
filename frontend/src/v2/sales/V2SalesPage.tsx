import { useState } from "react";
import { CirclePlus } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router";
import { useActiveShop } from "../../app/shopContext";
import { AppGatewaysProvider } from "../../core/gateways/GatewaysProvider";
import { businessDate } from "../../features/expenses/businessDay";
import { saleLink } from "../../features/sales/salesNav";
import { Button, ChoiceChips, EmptyState, SearchField } from "../../shared/ui";
import { useV2Profile } from "../profile/v2ProfileContext";
import { SEARCH_DELAY_MS } from "../sale/ArticleSearchDialog";
import { useDebounced } from "../ui/useDebounced";
import type { HomeRole } from "../home/homeSales";
import { V2_SEGMENTS, v2Path } from "../shell/v2Paths";
import { DayFigures } from "./DayFigures";
import { DayPicker } from "./DayPicker";
import type { DayQuery } from "./salesDay";
import { SalesList } from "./SalesList";
import { SaleSheet } from "./SaleSheet";
import { bothReady, useSaleRefs, useSalesDay } from "./useSalesDay";
import { FoundSales } from "./FoundSales";

/** Un rôle sans écran Ventes v2 (comptable, chauffeur) : phrase claire, jamais une page blanche. */
export const NO_SALES_FOR_ROLE =
  "Les ventes v2 sont réservées au gérant et au vendeur. Utilisez l'écran habituel de la boutique.";

/** Recherche d'une vente (Motos, gérant) : numéro ou châssis, toutes dates (Figma Ventes 1). */
export const SALES_SEARCH_LABEL = "Rechercher une vente";
export const SALES_SEARCH_HINT = "N° de vente ou châssis";

type View = "toutes" | "annulees";
const VIEWS: readonly { value: View; label: string }[] = [
  { value: "toutes", label: "Toutes" },
  { value: "annulees", label: "Annulées" },
];

/** Écran Ventes v2 (docs/parcours/ventes.md, Figma 03 Ventes) : liste par jour, fiche `?id=`. */
export function V2SalesPage() {
  const { shopId, role } = useActiveShop();
  if (role !== "owner" && role !== "seller") return <EmptyState message={NO_SALES_FOR_ROLE} />;
  return (
    <AppGatewaysProvider>
      <SalesScreen shopId={shopId} role={role} />
    </AppGatewaysProvider>
  );
}

function SalesScreen({ shopId, role }: { shopId: string; role: HomeRole }) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const today = businessDate(new Date());
  const [query, setQuery] = useState<DayQuery>({ day: today, flaggedOnly: false });
  const refs = useSaleRefs(shopId, role);
  const day = useSalesDay(shopId, query);
  const searchable = useV2Profile().salesSearch && role === "owner";
  const [typed, setTyped] = useState("");
  const settled = useDebounced(typed, SEARCH_DELAY_MS).trim();
  const searching = searchable && settled !== "";
  const id = params.get("id");
  const toNewSale = () => void navigate(v2Path(shopId, V2_SEGMENTS.newSale));

  if (id !== null) {
    return (
      <SaleSheet
        key={id}
        shopId={shopId}
        id={id}
        refs={refs}
        onBack={() => {
          setParams({});
        }}
        onFlagged={day.retry}
      />
    );
  }
  return (
    <>
      <div className="flex items-center gap-3">
        <h1 className="m-0 min-w-0 flex-1 text-title font-bold text-text">Ventes</h1>
        <Button icon={CirclePlus} onClick={toNewSale}>
          Nouvelle vente
        </Button>
      </div>
      {searchable && (
        <SearchField
          label={SALES_SEARCH_LABEL}
          placeholder={SALES_SEARCH_HINT}
          value={typed}
          onChange={setTyped}
        />
      )}
      {searching && (
        <FoundSales
          shopId={shopId}
          query={settled}
          refs={refs}
          onOpen={(saleId) => {
            setParams(new URLSearchParams(saleLink(saleId)));
          }}
          onNewSale={toNewSale}
        />
      )}
      {!searching && (
        <>
          <DayPicker
            day={query.day}
            today={today}
            onChange={(chosen) => {
              setQuery((current) => ({ ...current, day: chosen }));
            }}
          />
          {role === "owner" && (
            <ChoiceChips<View>
              label="Afficher"
              compact
              options={VIEWS}
              value={query.flaggedOnly ? "annulees" : "toutes"}
              onChange={(view) => {
                setQuery((current) => ({ ...current, flaggedOnly: view === "annulees" }));
              }}
            />
          )}
          {!query.flaggedOnly && <DayFigures load={day.load} day={query.day} today={today} />}
          <SalesList
            load={bothReady(refs.load, day.load)}
            flaggedOnly={query.flaggedOnly}
            retry={() => {
              refs.retry();
              day.retry();
            }}
            onOpen={(saleId) => {
              setParams(new URLSearchParams(saleLink(saleId)));
            }}
            onNewSale={toNewSale}
          />
        </>
      )}
    </>
  );
}
