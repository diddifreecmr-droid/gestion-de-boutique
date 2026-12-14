import { X } from "lucide-react";
import { IconButton, TextField } from "../../shared/ui";
import { countAmount } from "../profile/amounts";
import { useV2Profile } from "../profile/v2ProfileContext";
import type { DraftLine } from "./transferLines";
import { COUNT_LABEL, REMOVE_MODEL } from "./transferText";

export interface TransferLineCardProps {
  line: DraftLine;
  /** Stock du modèle au lieu de départ. */
  stock: number;
  fromName: string;
  /** Message du nombre (absent, au-delà du stock), affiché après une tentative. */
  error: string | null;
  onCount: (count: string) => void;
  onRemove: () => void;
}

/** Carte d'un modèle (Figma « 1 ter ») : stock au départ, nombre de motos, ✕ pour le retirer. */
export function TransferLineCard(props: TransferLineCardProps) {
  const { line, stock, fromName, error, onCount, onRemove } = props;
  const { counted } = useV2Profile();
  return (
    <section
      aria-label={line.name}
      className="flex flex-col gap-3 rounded-lg bg-surface p-4 shadow-card"
    >
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h3 className="m-0 text-body font-semibold text-text">{line.name}</h3>
          <p className="m-0 text-caption text-text-muted">
            {`Stock à ${fromName} : ${countAmount(String(stock), counted)}`}
          </p>
        </div>
        <IconButton label={`${REMOVE_MODEL} ${line.name}`} icon={X} onClick={onRemove} />
      </div>
      <TextField
        label={`${COUNT_LABEL} — ${line.name}`}
        inputMode="numeric"
        suffix={counted.many}
        value={line.count}
        error={error ?? undefined}
        onChange={(event) => {
          onCount(event.target.value);
        }}
      />
    </section>
  );
}
