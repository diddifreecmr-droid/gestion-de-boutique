import { useState } from "react";
import { Check } from "lucide-react";
import type { Expense } from "../../core/gateways/expensesContract";
import { AmountField, Button, TextField } from "../../shared/ui";
import { V2TopBar } from "../ui/V2TopBar";
import { ADD_EXPENSE, AMOUNT_LABEL, DATE_LABEL, NOTE_LABEL, SUBMIT_EXPENSE } from "./dashboardText";
import {
  emptyExpense,
  expenseProblems,
  useDashboardExpense,
  type ExpenseDraft,
} from "./useDashboardExpense";

export interface DashboardExpenseFormProps {
  shopId: string;
  /** Jour métier (date par défaut, limite haute). */
  today: string;
  onBack: () => void;
  onRecorded: (expense: Expense) => void;
}

/** Ajouter une dépense (T5) : montant, date (aujourd'hui d'office), notes facultatives. */
export function DashboardExpenseForm({
  shopId,
  today,
  onBack,
  onRecorded,
}: DashboardExpenseFormProps) {
  const [draft, setDraft] = useState<ExpenseDraft>(() => emptyExpense(today));
  const { submit, submitting, showErrors, message } = useDashboardExpense(
    shopId,
    today,
    onRecorded,
  );
  const problems = showErrors ? expenseProblems(draft, today) : {};
  const patch = (changes: Partial<ExpenseDraft>) => {
    setDraft((current) => ({ ...current, ...changes }));
  };
  return (
    <>
      <V2TopBar title={ADD_EXPENSE} onBack={onBack} />
      <form
        className="flex flex-col gap-4"
        aria-label={ADD_EXPENSE}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void submit(draft);
        }}
      >
        <AmountField
          label={AMOUNT_LABEL}
          value={draft.amount}
          error={problems.amount}
          onChange={(amount) => {
            patch({ amount });
          }}
        />
        <TextField
          label={DATE_LABEL}
          type="date"
          max={today}
          value={draft.spentOn}
          error={problems.date}
          onChange={(event) => {
            patch({ spentOn: event.target.value });
          }}
        />
        <TextField
          label={NOTE_LABEL}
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
          {SUBMIT_EXPENSE}
        </Button>
      </form>
    </>
  );
}
