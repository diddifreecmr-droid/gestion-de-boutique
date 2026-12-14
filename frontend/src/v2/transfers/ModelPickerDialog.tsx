import { useId, useRef, useState } from "react";
import { X } from "lucide-react";
import type { StockLine } from "../../features/stock/stockView";
import { EmptyState, IconButton, ListCard, ListCardRow, SearchField } from "../../shared/ui";
import { useFocusTrap } from "../../shared/ui/useFocusTrap";
import { countAmount } from "../profile/amounts";
import { useV2Profile } from "../profile/v2ProfileContext";
import { matchesSearch } from "../stock/stockLines";
import { atPlace } from "../stock/stockPlaces";
import { PICK_CLOSE, PICK_SEARCH, PICK_TITLE } from "./transferText";

export interface ModelPickerDialogProps {
  /** Modèles de la matrice du stock (déjà lue par le formulaire). */
  lines: readonly StockLine[];
  fromId: string;
  fromName: string;
  /** Modèles déjà dans le déplacement : non proposés. */
  excluded: readonly string[];
  onPick: (line: StockLine) => void;
  onClose: () => void;
}

/**
 * « Ajouter un modèle » (Figma « 1 bis ») : la recherche, et seulement les modèles qui ont du
 * stock au lieu de départ (« À Garoua-Boulaï : 12 motos »). Modale ARIA : focus piégé, Échap
 * et ✕ ferment.
 */
export function ModelPickerDialog(props: ModelPickerDialogProps) {
  const { lines, fromId, fromName, excluded, onPick, onClose } = props;
  const { counted } = useV2Profile();
  const titleId = useId();
  const fieldId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const onKeyDown = useFocusTrap(panelRef, true, onClose, fieldId);
  const here = lines
    .filter((line) => !excluded.includes(line.articleId))
    .map((line) => atPlace(line, fromId))
    .filter((line) => Number(line.total) > 0 && matchesSearch(line, query));
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-text/50 sm:items-center sm:p-4">
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className="safe-bottom-4 flex max-h-screen w-full max-w-150 flex-col gap-4 overflow-y-auto rounded-t-lg bg-bg px-4 pt-4 shadow-sheet sm:rounded-lg"
      >
        <div className="flex items-center gap-4">
          <h2 id={titleId} className="m-0 min-w-0 flex-1 text-title-sm font-semibold text-text">
            {PICK_TITLE}
          </h2>
          <IconButton label={PICK_CLOSE} icon={X} onClick={onClose} />
        </div>
        <SearchField id={fieldId} label={PICK_SEARCH} value={query} onChange={setQuery} />
        {here.length === 0 ? (
          <EmptyState message={`Aucun modèle en stock à ${fromName}.`} />
        ) : (
          <ListCard label="Modèles en stock">
            {here.map((line) => (
              <ListCardRow
                key={line.articleId}
                title={line.name}
                subtitle={`À ${fromName} : ${countAmount(line.total, counted)}`}
                onOpen={() => {
                  onPick(line);
                }}
              />
            ))}
          </ListCard>
        )}
      </div>
    </div>
  );
}
