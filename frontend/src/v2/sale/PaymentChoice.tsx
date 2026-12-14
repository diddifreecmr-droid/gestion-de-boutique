import { Banknote, Clock, Wallet } from "lucide-react";
import { ChoiceChips, TextField, type ChoiceOption } from "../../shared/ui";
import type { SaleModes } from "./saleCommand";
import type { PaymentChoice } from "./saleDraft";
import { PAYMENT_LABELS } from "./saleText";

export const PAYMENT_LABEL = "Paiement";
export const MOBILE_MONEY_REFERENCE = "Numéro Mobile Money (facultatif)";

export interface PaymentChoiceProps {
  modes: SaleModes;
  value: PaymentChoice;
  reference: string;
  onChange: (payment: PaymentChoice) => void;
  onReference: (reference: string) => void;
}

/**
 * Paiement (étape 5) : Espèces (d'office), Mobile Money, Crédit. Mobile Money n'est proposé
 * que si la boutique a un mode de cette famille ; son numéro est facultatif (pas de distinction
 * Orange / MTN à la saisie, décision du 2026-12-12).
 */
export function PaymentChoiceChips(props: PaymentChoiceProps) {
  const { modes, value, reference, onChange, onReference } = props;
  const options: ChoiceOption<PaymentChoice>[] = [
    { value: "cash", label: PAYMENT_LABELS.cash, icon: Banknote },
    ...(modes.mobileMoney === null
      ? []
      : [{ value: "mobile_money" as const, label: PAYMENT_LABELS.mobile_money, icon: Wallet }]),
    { value: "credit", label: PAYMENT_LABELS.credit, icon: Clock },
  ];
  return (
    <section aria-label={PAYMENT_LABEL} className="flex flex-col gap-4">
      <ChoiceChips
        label={PAYMENT_LABEL}
        stacked
        options={options}
        value={value}
        onChange={onChange}
      />
      {value === "mobile_money" && (
        <TextField
          label={MOBILE_MONEY_REFERENCE}
          type="tel"
          inputMode="tel"
          autoComplete="off"
          value={reference}
          onChange={(event) => {
            onReference(event.target.value);
          }}
        />
      )}
    </section>
  );
}
