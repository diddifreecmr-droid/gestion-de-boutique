import { useId, useState, type ReactNode } from "react";
import { SearchX } from "lucide-react";
import type { StockLine } from "../../features/stock/stockView";
import { ChoiceChips, EmptyState, ListCard } from "../../shared/ui";
import { nounCount } from "../profile/v2Profile";
import { useV2Profile } from "../profile/v2ProfileContext";
import { noItemMatch } from "../profile/v2Words";
import { SectionHeader } from "../ui/SectionHeader";
import { matchesSearch } from "./stockLines";
import { atPlace, defaultPlace, placeChoices, placeName } from "./stockPlaces";
import { StockRow } from "./StockRow";
import { WatchSection } from "./StockSections";

export const PLACE_LABEL = "Lieu du stock";
export const ALL_PLACES_TITLE = "Articles, tous les lieux";

export interface PlaceStockProps {
  lines: readonly StockLine[];
  query: string;
  /** Champ de recherche, posé sous le choix du lieu (Figma). */
  search: ReactNode;
  owner: boolean;
  shopId: string;
}

/**
 * Stock par lieu (Motos, Figma « Variante — stock par lieu ») : choix du lieu (Garoua d'office),
 * « À surveiller » de ce lieu, puis la liste à plat « Marque Modèle » avec sa quantité ici, sans
 * titres de marque ni filtre ; le détail d'une ligne donne le stock de chaque lieu.
 */
export function PlaceStock({ lines, query, search, owner, shopId }: PlaceStockProps) {
  const profile = useV2Profile();
  const listId = useId();
  const [place, setPlace] = useState(() => defaultPlace(lines));
  const here = lines.map((line) => atPlace(line, place));
  const shown = here.filter((line) => matchesSearch(line, query));
  const name = placeName(lines, place);
  const title = name === null ? ALL_PLACES_TITLE : `Articles à ${name}`;
  return (
    <>
      <ChoiceChips
        label={PLACE_LABEL}
        compact
        options={placeChoices(lines)}
        value={place}
        onChange={setPlace}
      />
      {search}
      {query.trim() === "" && <WatchSection lines={here} owner={owner} shopId={shopId} />}
      {shown.length === 0 ? (
        <EmptyState icon={SearchX} message={noItemMatch(profile, query)} />
      ) : (
        <section aria-labelledby={listId} className="flex flex-col gap-2">
          <SectionHeader id={listId} title={title} meta={nounCount(shown.length, profile.item)} />
          <ListCard label={title}>
            {shown.map((line) => (
              <StockRow
                key={line.articleId}
                line={line}
                title={line.name}
                owner={owner}
                shopId={shopId}
              />
            ))}
          </ListCard>
        </section>
      )}
    </>
  );
}
