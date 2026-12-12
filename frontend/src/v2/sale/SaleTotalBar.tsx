import { Check } from "lucide-react";
import { formatMoney } from "../../shared/format";
import { ActionBar, Button } from "../../shared/ui";
import type { PaymentChoice } from "./saleDraft";
import { totalSummary } from "./saleText";

export const VALIDATE_SALE = "Valider la vente";

export interface SaleTotalBarProps {
  total: number;
  lineCount: number;
  payment: PaymentChoice;
  submitting: boolean;
  onSubmit: () => void;
}

/**
 * Barre « Total » collée en bas (Figma « ActionBar ») : « Total », « 2 articles · Espèces »,
 * le montant en primary, puis « Valider la vente » (seul bouton primaire de l'écran).
 */
export function SaleTotalBar({
  total,
  lineCount,
  payment,
  submitting,
  onSubmit,
}: SaleTotalBarProps) {
  return (
    <div className="sticky bottom-0 z-20 -mx-4">
      <ActionBar
        fixed={false}
        summary={
          <p className="m-0 flex items-center justify-between gap-4">
            <span className="flex flex-col">
              <span className="text-label font-semibold">Total</span>
              <span className="text-body text-text-muted">{totalSummary(lineCount, payment)}</span>
            </span>
            <strong className="text-amount font-bold text-primary tabular-nums">
              {formatMoney(total)}
            </strong>
          </p>
        }
      >
        <Button size="lg" fullWidth icon={Check} loading={submitting} onClick={onSubmit}>
          {VALIDATE_SALE}
        </Button>
      </ActionBar>
    </div>
  );
}
