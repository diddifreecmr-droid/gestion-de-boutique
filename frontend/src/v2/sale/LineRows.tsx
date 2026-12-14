import type { ReactNode } from "react";
import { usePieceWords } from "../../features/sales/saleStock";
import { ListCard, ListCardRow } from "../../shared/ui";
import { LineCard } from "./LineCard";
import { v2LineTotal, type V2Line } from "./saleDraft";
import { lineSubtitle } from "./saleText";
import { vehicleSubtitle } from "./vehicleLine";

export const LINES_LABEL = "Articles de la vente";

export interface LineRowsProps {
  lines: readonly V2Line[];
  openKey: string | null;
  locationName: string;
  showErrors: boolean;
  onChange: (line: V2Line) => void;
  onOpen: (key: string) => void;
  onValidate: () => void;
  onRemove: (key: string) => void;
}

/**
 * Les articles de la vente dans l'ordre du brouillon : la carte ouverte telle quelle, les
 * articles validés repliés en lignes (nom, calcul, montant) groupées en cartes de liste ;
 * toucher une ligne la rouvre à sa place (étape 5 bis).
 */
export function LineRows(props: LineRowsProps) {
  const { lines, openKey, locationName, showErrors, onChange, onOpen, onValidate, onRemove } =
    props;
  const words = usePieceWords();
  const blocks: ReactNode[] = [];
  let group: V2Line[] = [];
  const flush = () => {
    if (group.length === 0) return;
    const rows = group;
    group = [];
    blocks.push(
      <ListCard key={`rows-${rows[0]?.key ?? ""}`} label={LINES_LABEL}>
        {rows.map((line) => (
          <ListCardRow
            key={line.key}
            title={line.article.name}
            subtitle={line.vehicle ? vehicleSubtitle(line) : lineSubtitle(line, words)}
            amount={v2LineTotal(line)}
            onOpen={() => {
              onOpen(line.key);
            }}
          />
        ))}
      </ListCard>,
    );
  };
  for (const line of lines) {
    if (line.key !== openKey) {
      group.push(line);
      continue;
    }
    flush();
    blocks.push(
      <LineCard
        key={line.key}
        line={line}
        locationName={locationName}
        showErrors={showErrors}
        onChange={onChange}
        onValidate={onValidate}
        onRemove={() => {
          onRemove(line.key);
        }}
      />,
    );
  }
  flush();
  return <>{blocks}</>;
}
