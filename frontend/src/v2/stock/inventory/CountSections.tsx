import { SearchX } from "lucide-react";
import type { PieceWords } from "../../../core/profile/pieceWords";
import { groupByFabric } from "../../../features/catalog/fabricGroups";
import { EmptyState, ListCard } from "../../../shared/ui";
import { SectionHeader } from "../../ui/SectionHeader";
import { matchesSearch } from "../stockLines";
import { LOOSE_TITLE } from "../StockSections";
import { noMatch } from "../stockText";
import { CountRow } from "./CountRow";
import { initialDraft, type CountDraft, type CountRow as Row, type Drafts } from "./inventoryCounts";
import { countListLabel } from "./inventoryText";

export interface CountSectionsProps {
  rows: readonly Row[];
  drafts: Drafts;
  initial: Drafts;
  words: PieceWords;
  /** Recherche pendant la frappe : compter un tissu à la fois (étape 5). */
  query: string;
  onChange: (articleId: string, draft: CountDraft) => void;
}

function Rows({ items, drafts, initial, words, onChange }: CountSectionsProps & { items: Row[] }) {
  return items.map((row) => {
    const id = row.line.articleId;
    return (
      <CountRow
        key={id}
        row={row}
        title={row.fabric === null ? row.line.name : row.color}
        draft={drafts[id] ?? initialDraft(row)}
        initial={initial[id] ?? initialDraft(row)}
        words={words}
        onChange={(draft) => {
          onChange(id, draft);
        }}
      />
    );
  });
}

/**
 * La liste à compter, par tissu → couleurs (Figma S5), puis « Autres articles » hors
 * nomenclature ; pas de bloc « À surveiller » ici. Recherche sans résultat : une phrase.
 */
export function CountSections(props: CountSectionsProps) {
  const { rows, query } = props;
  const visible = rows.filter((row) => matchesSearch(row.line, query));
  if (visible.length === 0) return <EmptyState icon={SearchX} message={noMatch(query)} />;
  const groups = groupByFabric(visible);
  const loose = groups.filter((group) => group.fabric === null).flatMap((group) => group.items);
  return (
    <>
      {groups.map((group) =>
        group.fabric === null ? null : (
          <section key={group.fabric} aria-label={group.fabric} className="flex flex-col gap-2">
            <SectionHeader title={group.fabric} />
            <ListCard label={countListLabel(group.fabric)}>
              <Rows {...props} items={group.items} />
            </ListCard>
          </section>
        ),
      )}
      {loose.length > 0 && (
        <section aria-label={LOOSE_TITLE} className="flex flex-col gap-2">
          <SectionHeader title={LOOSE_TITLE} />
          <ListCard label={LOOSE_TITLE}>
            <Rows {...props} items={loose} />
          </ListCard>
        </section>
      )}
    </>
  );
}
