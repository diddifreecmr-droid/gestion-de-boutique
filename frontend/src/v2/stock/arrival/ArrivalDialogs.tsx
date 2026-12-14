import { priceGapText, type PriceGap } from "../../../features/purchasing/priceGap";
import { ConfirmDialog } from "../../../shared/ui";
import type { ArrivalLine } from "./arrivalDraft";
import { ABANDON_TITLE, abandonText } from "./arrivalText";
import { useArrivalVocab } from "./arrivalVocab";

export const PRICE_GAP_TITLE = "Prix très différent du dernier arrivage";
export const CONFIRM_PRICES = "Confirmer les prix";

export interface ArrivalDialogsProps {
  lines: readonly ArrivalLine[];
  /** « Abandonner cet arrivage ? » après ‹ quand des tissus sont saisis. */
  leaving: boolean;
  onAbandon: () => void;
  onStay: () => void;
  /** Écart de prix signalé par le serveur ; `null` sinon. */
  gaps: PriceGap[] | null;
  onConfirmGaps: () => void;
  onFixGaps: () => void;
}

/**
 * Les deux confirmations de l'arrivage : abandon par ‹ et écart de prix (`422
 * PRICE_GAP_CONFIRMATION_REQUIRED`, même règle que la v1 : « Le dernier achat était à … »).
 */
export function ArrivalDialogs(props: ArrivalDialogsProps) {
  const { lines, leaving, onAbandon, onStay, gaps, onConfirmGaps, onFixGaps } = props;
  const vocab = useArrivalVocab();
  return (
    <>
      <ConfirmDialog
        open={leaving}
        title={ABANDON_TITLE}
        confirmLabel="Abandonner"
        cancelLabel="Continuer l'arrivage"
        onConfirm={onAbandon}
        onCancel={onStay}
      >
        {abandonText(lines.length, vocab)}
      </ConfirmDialog>
      <ConfirmDialog
        open={gaps !== null}
        title={PRICE_GAP_TITLE}
        confirmLabel={CONFIRM_PRICES}
        cancelLabel="Corriger"
        onConfirm={onConfirmGaps}
        onCancel={onFixGaps}
      >
        {(gaps ?? []).map((gap) => (
          <p key={gap.line} className="m-0">
            {`${lines[gap.line]?.article.name ?? "Article"} : ${priceGapText(gap)}`}
          </p>
        ))}
      </ConfirmDialog>
    </>
  );
}
