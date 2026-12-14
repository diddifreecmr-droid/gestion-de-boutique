import { formatMoney } from "../../shared/format";
import { AmountField } from "../../shared/ui";

export const CREDIT_TITLE = "Crédit";
export const DEPOSIT_LABEL = "Acompte versé aujourd'hui";
export const DEPOSIT_HINT = "0 si rien n'est versé";

export interface CreditDepositProps {
  deposit: number | null;
  total: number;
  error?: string | undefined;
  onDeposit: (deposit: number | null) => void;
}

/** Crédit (étape 6) : seulement l'acompte versé aujourd'hui (0 accepté) et « Reste à payer ». */
export function CreditDeposit({ deposit, total, error, onDeposit }: CreditDepositProps) {
  const remaining = Math.max(0, total - (deposit ?? 0));
  return (
    <section aria-label={CREDIT_TITLE} className="flex flex-col gap-4">
      <AmountField
        label={DEPOSIT_LABEL}
        hint={DEPOSIT_HINT}
        value={deposit}
        error={error}
        onChange={onDeposit}
      />
      <p className="m-0 flex items-baseline justify-between gap-4 text-credit-text">
        <span className="text-lead">Reste à payer</span>
        <strong className="text-amount font-bold tabular-nums">{formatMoney(remaining)}</strong>
      </p>
    </section>
  );
}
