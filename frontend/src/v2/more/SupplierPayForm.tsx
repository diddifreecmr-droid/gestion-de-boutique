import { useState } from "react";
import { Banknote, Check, Wallet } from "lucide-react";
import { formatMoney } from "../../shared/format";
import { AmountField, Button, ChoiceChips, TextField, type ChoiceOption } from "../../shared/ui";
import type { SaleModes } from "../sale/saleCommand";
import { PAYMENT_LABELS } from "../sale/saleText";
import { V2TopBar } from "../ui/V2TopBar";
import type { SupplierAccount, SupplierPaymentResult } from "./moreDeps";
import { SupplierPicker } from "./SupplierPicker";
import {
  AFTER_LABEL,
  AMOUNT_LABEL,
  BALANCE,
  MOBILE_MONEY_REFERENCE,
  MODE_LABEL,
  NOTE_LABEL,
  NOTE_PLACEHOLDER,
  PAY_TITLE,
  SUBMIT_PAYMENT,
} from "./supplierText";
import {
  emptyPayment,
  paymentProblems,
  useSupplierPay,
  type PaymentDraft,
  type PaymentMode,
  type PaymentSent,
} from "./useSupplierPay";

export interface SupplierPayFormProps {
  shopId: string;
  modes: SaleModes;
  suppliers: readonly SupplierAccount[];
  /** Fournisseur déjà rempli (depuis sa fiche, P2) ; absent : champ vide. */
  initial: SupplierAccount | null;
  onBack: () => void;
  onRecorded: (result: SupplierPaymentResult, sent: PaymentSent) => void;
}

/** Reste dû du fournisseur choisi et « Reste après ce paiement » (P3). */
function Balance({ supplier, amount }: { supplier: SupplierAccount; amount: number | null }) {
  const after = amount === null ? null : Math.max(0, supplier.balance - amount);
  return (
    <>
      <p className="m-0 flex items-baseline justify-between gap-4 rounded-lg bg-surface p-4 shadow-card">
        <span className="text-body text-text-muted">{BALANCE}</span>
        <strong className="text-lead font-bold tabular-nums text-credit-text">
          {formatMoney(supplier.balance)}
        </strong>
      </p>
      {after !== null && (
        <p className="m-0 flex items-baseline justify-between gap-4 text-credit-text">
          <span className="text-body">{AFTER_LABEL}</span>
          <strong className="text-lead font-bold tabular-nums">{formatMoney(after)}</strong>
        </p>
      )}
    </>
  );
}

/**
 * Payer un fournisseur (P3) : fournisseur avec propositions, son reste dû, montant, Espèces /
 * Mobile Money (numéro facultatif), notes, « Reste après ce paiement » calculé, puis
 * « Valider le paiement ». Le paiement va au plus ancien arrivage non soldé (serveur).
 */
export function SupplierPayForm(props: SupplierPayFormProps) {
  const { shopId, modes, suppliers, initial, onBack, onRecorded } = props;
  const [draft, setDraft] = useState<PaymentDraft>(() => emptyPayment(initial));
  const { submit, submitting, showErrors, message } = useSupplierPay(shopId, modes, onRecorded);
  const problems = showErrors ? paymentProblems(draft) : {};
  const patch = (changes: Partial<PaymentDraft>) => {
    setDraft((current) => ({ ...current, ...changes }));
  };
  const options: ChoiceOption<PaymentMode>[] = [
    { value: "cash", label: PAYMENT_LABELS.cash, icon: Banknote },
    ...(modes.mobileMoney === null
      ? []
      : [{ value: "mobile_money" as const, label: PAYMENT_LABELS.mobile_money, icon: Wallet }]),
  ];
  return (
    <>
      <V2TopBar title={PAY_TITLE} onBack={onBack} />
      <form
        className="flex flex-col gap-4"
        aria-label={PAY_TITLE}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void submit(draft);
        }}
      >
        <SupplierPicker
          suppliers={suppliers}
          value={draft.supplier}
          error={problems.supplier}
          onChange={(supplier) => {
            patch({ supplier });
          }}
        />
        {draft.supplier.chosen !== null && (
          <Balance supplier={draft.supplier.chosen} amount={draft.amount} />
        )}
        <AmountField
          label={AMOUNT_LABEL}
          value={draft.amount}
          error={problems.amount}
          onChange={(amount) => {
            patch({ amount });
          }}
        />
        <ChoiceChips
          label={MODE_LABEL}
          stacked
          options={options}
          value={draft.mode}
          onChange={(mode) => {
            patch({ mode });
          }}
        />
        {draft.mode === "mobile_money" && (
          <TextField
            label={MOBILE_MONEY_REFERENCE}
            type="tel"
            inputMode="tel"
            autoComplete="off"
            value={draft.reference}
            onChange={(event) => {
              patch({ reference: event.target.value });
            }}
          />
        )}
        <TextField
          label={NOTE_LABEL}
          placeholder={NOTE_PLACEHOLDER}
          autoComplete="off"
          value={draft.note}
          onChange={(event) => {
            patch({ note: event.target.value });
          }}
        />
        {message !== null && (
          <p role="alert" className="m-0 rounded-lg bg-danger-soft p-4 text-body text-danger-text">
            {message}
          </p>
        )}
        <Button type="submit" size="lg" fullWidth icon={Check} loading={submitting}>
          {SUBMIT_PAYMENT}
        </Button>
      </form>
    </>
  );
}
