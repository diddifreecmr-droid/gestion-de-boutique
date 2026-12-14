import { useState } from "react";
import { Banknote, Check, Wallet } from "lucide-react";
import { formatMoney } from "../../shared/format";
import { AmountField, Button, ChoiceChips, TextField, type ChoiceOption } from "../../shared/ui";
import type { SaleModes } from "../sale/saleCommand";
import { PAYMENT_LABELS } from "../sale/saleText";
import type { CustomerPayment } from "./creditDeps";
import {
  AFTER_LABEL,
  AMOUNT_LABEL,
  MOBILE_MONEY_REFERENCE,
  MODE_LABEL,
  ORDER_LABEL,
  ORDER_PLACEHOLDER,
  PAYMENT_TITLE,
  SUBMIT_PAYMENT,
} from "./creditText";
import { EMPTY_PICK, pickOf, type PickedCustomer } from "./customerPick";
import { DueCard } from "./CustomerDue";
import { CustomerPicker } from "./CustomerPicker";
import { useCustomerDue } from "./useCustomerDue";
import {
  emptyPayment,
  paymentProblems,
  usePaymentSubmit,
  type PaymentDraft,
  type PaymentMode,
  type PaymentSent,
} from "./usePaymentSubmit";

export interface PaymentFormProps {
  shopId: string;
  modes: SaleModes;
  /** Client déjà rempli (fiche du gérant, G1) ; absent : champ vide (vendeur, V0). */
  initial?: PickedCustomer;
  onRecorded: (result: CustomerPayment, sent: PaymentSent) => void;
  /** Titre en h1 (vendeur) ; faux quand une barre du haut porte déjà le titre (gérant). */
  heading?: boolean;
}

/** Reste du client et « Reste après ce versement » (V2), une fois le client choisi. */
function DueBlock({
  shopId,
  customer,
  amount,
}: {
  shopId: string;
  customer: PickedCustomer;
  amount: number | null;
}) {
  const due = useCustomerDue(shopId, customer.id);
  const after = due.status === "ready" && amount !== null ? Math.max(0, due.value - amount) : null;
  return (
    <>
      <DueCard load={due} />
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
 * « Enregistrer un versement » (V0 à V2) : client avec propositions, son reste, montant,
 * Espèces / Mobile Money (numéro facultatif), note « Commande », puis « Valider le versement ».
 */
export function PaymentForm({
  shopId,
  modes,
  initial,
  onRecorded,
  heading = true,
}: PaymentFormProps) {
  const [draft, setDraft] = useState<PaymentDraft>(() =>
    emptyPayment(initial === undefined ? EMPTY_PICK : pickOf(initial)),
  );
  const { submit, submitting, showErrors, message } = usePaymentSubmit(shopId, modes, onRecorded);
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
  const customer = draft.customer.chosen ? draft.customer.existing : null;
  return (
    <form
      className="flex flex-col gap-4"
      aria-label={PAYMENT_TITLE}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void submit(draft);
      }}
    >
      {heading && <h1 className="m-0 text-title font-bold text-text">{PAYMENT_TITLE}</h1>}
      <CustomerPicker
        shopId={shopId}
        value={draft.customer}
        error={problems.customer}
        onChange={(pick) => {
          patch({ customer: pick });
        }}
      />
      {customer !== null && <DueBlock shopId={shopId} customer={customer} amount={draft.amount} />}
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
        label={ORDER_LABEL}
        placeholder={ORDER_PLACEHOLDER}
        autoComplete="off"
        value={draft.orderNote}
        onChange={(event) => {
          patch({ orderNote: event.target.value });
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
  );
}
