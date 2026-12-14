import { Check } from "lucide-react";
import { formatMoney } from "../../../shared/format";
import { ActionBar, Button } from "../../../shared/ui";
import type { ArrivalCosting } from "./arrivalCosting";
import { TOTAL_TITLE, totalSummary, VALIDATE_ARRIVAL } from "./arrivalText";
import { useArrivalVocab } from "./arrivalVocab";

export interface ArrivalTotalBarProps {
  costing: ArrivalCosting;
  submitting: boolean;
  onSubmit: () => void;
}

/**
 * Barre collée en bas (Figma S3 / S4) : « Coût total du bon », « 3 tissus · 195 m » (ou
 * « + coûts »), le montant en primary, puis « Valider l'arrivage » (seul bouton primaire).
 */
export function ArrivalTotalBar({ costing, submitting, onSubmit }: ArrivalTotalBarProps) {
  const vocab = useArrivalVocab();
  return (
    <div className="sticky bottom-0 z-20 -mx-4">
      <ActionBar
        fixed={false}
        summary={
          <p className="m-0 flex items-center justify-between gap-4">
            <span className="flex flex-col">
              <span className="text-label font-semibold">{TOTAL_TITLE}</span>
              <span className="text-body text-text-muted">
                {totalSummary(costing, costing.fees > 0, vocab)}
              </span>
            </span>
            <strong className="text-amount font-bold text-primary tabular-nums">
              {formatMoney(costing.total)}
            </strong>
          </p>
        }
      >
        <Button size="lg" fullWidth icon={Check} loading={submitting} onClick={onSubmit}>
          {VALIDATE_ARRIVAL}
        </Button>
      </ActionBar>
    </div>
  );
}
