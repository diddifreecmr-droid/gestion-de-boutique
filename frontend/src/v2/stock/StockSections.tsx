import { useId } from "react";
import { PackageCheck, SearchX } from "lucide-react";
import type { StockLine } from "../../features/stock/stockView";
import { EmptyState, ListCard } from "../../shared/ui";
import { nounCount, variantsOf } from "../profile/v2Profile";
import { useV2Profile } from "../profile/v2ProfileContext";
import { noItemMatch, nothingToWatch } from "../profile/v2Words";
import { SectionHeader } from "../ui/SectionHeader";
import { fabricGroups, toWatch, type FabricLine } from "./stockLines";
import { StockRow } from "./StockRow";

export const WATCH_TITLE = "À surveiller";
export const LOOSE_TITLE = "Autres articles";

interface SectionProps {
  lines: readonly StockLine[];
  owner: boolean;
  shopId: string;
}

/** « À surveiller » en tête de liste : ruptures puis stock bas ; rien à surveiller : une phrase. */
export function WatchSection({ lines, owner, shopId }: SectionProps) {
  const id = useId();
  const profile = useV2Profile();
  const watched = toWatch(lines);
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <SectionHeader id={id} title={WATCH_TITLE} />
      {watched.length === 0 ? (
        <EmptyState icon={PackageCheck} message={nothingToWatch(profile)} />
      ) : (
        <ListCard label={WATCH_TITLE}>
          {watched.map((line) => (
            <StockRow
              key={line.articleId}
              line={line}
              title={line.name}
              owner={owner}
              shopId={shopId}
            />
          ))}
        </ListCard>
      )}
    </section>
  );
}

function Rows({
  items,
  owner,
  shopId,
}: { items: readonly FabricLine[] } & Omit<SectionProps, "lines">) {
  return items.map((item) => (
    <StockRow
      key={item.line.articleId}
      line={item.line}
      title={item.color}
      owner={owner}
      shopId={shopId}
    />
  ));
}

/**
 * La liste par tissu → couleurs (Figma S0 ; Prêt-à-porter : article → références) : un bloc par
 * nom avec son nombre de déclinaisons, puis « Autres articles » pour ceux hors nomenclature.
 * Recherche sans résultat : une phrase.
 */
export function FabricSections({ lines, owner, shopId, query }: SectionProps & { query: string }) {
  const profile = useV2Profile();
  if (lines.length === 0) {
    return <EmptyState icon={SearchX} message={noItemMatch(profile, query)} />;
  }
  const groups = fabricGroups(lines);
  const loose = groups.filter((group) => group.fabric === null).flatMap((group) => group.items);
  return (
    <>
      {groups.map((group) =>
        group.fabric === null ? null : (
          <section key={group.fabric} aria-label={group.fabric} className="flex flex-col gap-2">
            <SectionHeader
              title={group.fabric}
              meta={nounCount(group.items.length, profile.variant)}
            />
            <ListCard label={variantsOf(profile, group.fabric)}>
              <Rows items={group.items} owner={owner} shopId={shopId} />
            </ListCard>
          </section>
        ),
      )}
      {loose.length > 0 && (
        <section aria-label={LOOSE_TITLE} className="flex flex-col gap-2">
          <SectionHeader title={LOOSE_TITLE} />
          <ListCard label={LOOSE_TITLE}>
            <Rows items={loose} owner={owner} shopId={shopId} />
          </ListCard>
        </section>
      )}
    </>
  );
}
