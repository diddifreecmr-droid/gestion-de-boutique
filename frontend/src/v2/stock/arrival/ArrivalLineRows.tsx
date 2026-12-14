import type { ReactNode } from "react";
import { usePieceWords } from "../../../features/sales/saleStock";
import { ListCard, ListCardRow } from "../../../shared/ui";
import type { ArrivalCosting } from "./arrivalCosting";
import type { ArrivalLine } from "./arrivalDraft";
import { ArrivalLineCard } from "./ArrivalLineCard";
import { lineSubtitle } from "./arrivalText";
import { useArrivalVocab } from "./arrivalVocab";

export interface ArrivalLineRowsProps {
  lines: readonly ArrivalLine[];
  openKey: string | null;
  locationName: string;
  costing: ArrivalCosting;
  showErrors: boolean;
  onChange: (line: ArrivalLine) => void;
  onOpen: (key: string) => void;
  onValidate: () => void;
  onRemove: (key: string) => void;
}

/**
 * Les tissus de l'arrivage dans l'ordre du brouillon (le dernier ajouté en tête) : la carte
 * ouverte telle quelle, les tissus validés repliés en lignes (nom, mètres · coût au mètre,
 * prix du lot) ; toucher une ligne la rouvre à sa place (étape 3).
 */
export function ArrivalLineRows(props: ArrivalLineRowsProps) {
  const { lines, openKey, locationName, costing, showErrors } = props;
  const { onChange, onOpen, onValidate, onRemove } = props;
  const words = usePieceWords();
  const vocab = useArrivalVocab();
  const label = vocab.linesLabel;
  const costed = new Map(costing.lines.map((line) => [line.key, line]));
  const blocks: ReactNode[] = [];
  let group: ArrivalLine[] = [];
  const flush = () => {
    if (group.length === 0) return;
    const rows = group;
    group = [];
    blocks.push(
      <ListCard key={`rows-${rows[0]?.key ?? ""}`} label={label}>
        {rows.map((line) => (
          <ListCardRow
            key={line.key}
            title={line.article.name}
            subtitle={lineSubtitle(line, costed.get(line.key), words, vocab)}
            amount={line.lotPrice ?? 0}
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
      <ArrivalLineCard
        key={line.key}
        line={line}
        locationName={locationName}
        costPerMeter={costed.get(line.key)?.costPerMeter ?? null}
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
