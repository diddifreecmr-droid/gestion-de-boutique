import { useId, useRef } from "react";
import type { PieceWords } from "../../../core/profile/pieceWords";
import { Button } from "../../../shared/ui";
import { useFocusTrap } from "../../../shared/ui/useFocusTrap";
import type { InventoryPreview } from "./inventoryApi";
import {
  BACK_TO_FIX,
  CHANGED_LIST,
  CONFIRM_LABEL,
  CONFIRM_TITLE,
  fromToText,
  gapText,
  modifiedText,
} from "./inventoryText";

/** L'aperçu ne retient aucun écart : le stock correspond déjà au comptage. */
export const NO_GAP = "Aucun écart : le stock correspond déjà à votre comptage.";

export interface InventoryConfirmDialogProps {
  /** Aperçu du serveur (la vérité affichée) : seules les lignes `changed` sont listées. */
  preview: InventoryPreview;
  /** Longueur du rouleau d'un article, pour écrire « 6 rouleaux + 12 m ». */
  rollLengthOf: (articleId: string) => string | null;
  words: PieceWords;
  /** Envoi en cours : « Confirmer » en attente, la fenêtre ne se ferme pas. */
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Confirmation de l'inventaire (étape 5 bis, Figma S5 bis) : chaque article modifié avec
 * « ancienne → nouvelle » et son écart, puis « Confirmer l'inventaire » / « Revenir corriger ».
 * Modale ARIA : focus piégé, Échap = revenir corriger, focus rendu à la fermeture.
 */
export function InventoryConfirmDialog(props: InventoryConfirmDialogProps) {
  const { preview, rollLengthOf, words, busy, onConfirm, onCancel } = props;
  const titleId = useId();
  const confirmId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const cancel = () => {
    if (!busy) onCancel();
  };
  const onKeyDown = useFocusTrap(panelRef, true, cancel, confirmId);
  const lines = preview.lines.filter((line) => line.changed);
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-text/50 p-4">
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className="flex max-h-full w-full max-w-150 flex-col gap-4 overflow-y-auto rounded-lg bg-surface p-6 shadow-sheet"
      >
        <h2 id={titleId} className="m-0 text-title-sm font-semibold text-text">
          {CONFIRM_TITLE}
        </h2>
        <p className="m-0 text-body text-text-muted">
          {lines.length === 0 ? NO_GAP : modifiedText(lines.length)}
        </p>
        {lines.length > 0 && (
          <ul aria-label={CHANGED_LIST} className="m-0 flex list-none flex-col gap-4 p-0">
            {lines.map((line) => (
              <li key={line.article_id} className="flex flex-col gap-0.5 text-body">
                <span className="font-semibold text-text">{line.display_name}</span>
                <span className="text-text">
                  {fromToText(
                    line.theoretical,
                    line.counted,
                    rollLengthOf(line.article_id),
                    line.stock_unit,
                    words,
                  )}
                </span>
                <span className="font-medium text-credit-text">
                  {gapText(line.gap, line.stock_unit)}
                </span>
              </li>
            ))}
          </ul>
        )}
        <Button id={confirmId} fullWidth loading={busy} onClick={onConfirm}>
          {CONFIRM_LABEL}
        </Button>
        <Button variant="secondary" fullWidth onClick={cancel}>
          {BACK_TO_FIX}
        </Button>
      </div>
    </div>
  );
}
