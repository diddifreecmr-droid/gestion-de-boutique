import { useState } from "react";
import { Check } from "lucide-react";
import type { Receivable } from "../../core/gateways/receivablesContract";
import { AmountField, Button, TextField } from "../../shared/ui";
import { CreditTopBar } from "./CreditTopBar";
import {
  DEBT_AMOUNT,
  DEBT_DATE,
  DEBT_NOTE,
  DEBT_TITLE,
  PHONE_LABEL,
  SUBMIT_DEBT,
} from "./creditText";
import { CustomerPicker } from "./CustomerPicker";
import { debtProblems, emptyDebt, type DebtDraft } from "./debtDraft";
import { useDebtSubmit } from "./useDebtSubmit";

export interface AddDebtFormProps {
  shopId: string;
  /** Jour métier (date par défaut, limite haute). */
  today: string;
  onBack: () => void;
  onRecorded: (receivable: Receivable) => void;
}

/**
 * « Ajouter une dette » (G2) : client (propositions, ou « Ajouter « nom » »), téléphone
 * facultatif d'un nouveau client, montant dû, date, note facultative → `POST /receivables`.
 */
export function AddDebtForm({ shopId, today, onBack, onRecorded }: AddDebtFormProps) {
  const [draft, setDraft] = useState<DebtDraft>(() => emptyDebt(today));
  const { submit, submitting, showErrors, message } = useDebtSubmit(shopId, today, onRecorded);
  const problems = showErrors ? debtProblems(draft, today) : {};
  const patch = (changes: Partial<DebtDraft>) => {
    setDraft((current) => ({ ...current, ...changes }));
  };
  const newCustomer = draft.customer.chosen && draft.customer.existing === null;
  return (
    <>
      <CreditTopBar title={DEBT_TITLE} onBack={onBack} />
      <form
        className="flex flex-col gap-4"
        aria-label={DEBT_TITLE}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void submit(draft);
        }}
      >
        <CustomerPicker
          shopId={shopId}
          allowNew
          value={draft.customer}
          error={problems.customer}
          onChange={(customer) => {
            patch({ customer });
          }}
        />
        {newCustomer && (
          <TextField
            label={PHONE_LABEL}
            type="tel"
            inputMode="tel"
            autoComplete="off"
            hint="9 chiffres, ex. 6 90 00 00 00"
            value={draft.phone}
            error={problems.phone}
            onChange={(event) => {
              patch({ phone: event.target.value });
            }}
          />
        )}
        <AmountField
          label={DEBT_AMOUNT}
          value={draft.amount}
          error={problems.amount}
          onChange={(amount) => {
            patch({ amount });
          }}
        />
        <TextField
          label={DEBT_DATE}
          type="date"
          max={today}
          value={draft.openedOn}
          error={problems.date}
          onChange={(event) => {
            patch({ openedOn: event.target.value });
          }}
        />
        <TextField
          label={DEBT_NOTE}
          autoComplete="off"
          placeholder="ex. tissu pris en octobre"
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
          {SUBMIT_DEBT}
        </Button>
      </form>
    </>
  );
}
