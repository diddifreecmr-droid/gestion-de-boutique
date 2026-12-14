import { Banknote, Clock, Wallet } from "lucide-react";
import { ChoiceChips, TextField, type ChoiceOption } from "../../shared/ui";
import type { SaleModes } from "./saleCommand";
import { asksPhone, type PaymentChoice } from "./saleDraft";
import { PAYMENT_LABELS } from "./saleText";

export const PAYMENT_LABEL = "Paiement";
export const CUSTOMER_PHONE = "Numéro du client (facultatif)";
export const NEW_PHONE_HINT = "9 chiffres, ex. 6 90 00 00 00";
export const EXISTING_PHONE_HINT =
  "Numéro de la fiche du client. Modifiez-le ici, pour cette vente seulement.";

export interface PaymentChoiceProps {
  modes: SaleModes;
  value: PaymentChoice;
  phone: string;
  /** Vrai quand le numéro vient de la fiche d'un client existant (étape 6 bis). */
  existingCustomer: boolean;
  phoneError?: string | undefined;
  onChange: (payment: PaymentChoice) => void;
  onPhone: (phone: string) => void;
}

/**
 * Paiement (étape 5) : Espèces (d'office), Mobile Money, Crédit. Mobile Money n'est proposé
 * que si la boutique a un mode de cette famille. En Mobile Money ou au crédit, un seul champ
 * « Numéro du client (facultatif) » : en Mobile Money, c'est aussi le numéro du paiement (pas de
 * distinction Orange / MTN, décision du 2026-12-12).
 */
export function PaymentChoiceChips(props: PaymentChoiceProps) {
  const { modes, value, phone, existingCustomer, phoneError, onChange, onPhone } = props;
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
      {asksPhone(value) && (
        <TextField
          label={CUSTOMER_PHONE}
          type="tel"
          inputMode="tel"
          autoComplete="off"
          hint={existingCustomer ? EXISTING_PHONE_HINT : NEW_PHONE_HINT}
          value={phone}
          error={phoneError}
          onChange={(event) => {
            onPhone(event.target.value);
          }}
        />
      )}
    </section>
  );
}
