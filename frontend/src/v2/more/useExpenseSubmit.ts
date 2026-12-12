import { useState } from "react";
import { ApiError, NetworkError } from "../../core/api/errors";
import type { Expense } from "../../core/gateways/expensesContract";
import { asError } from "../../features/sales/asError";
import { OFFLINE_MESSAGE } from "../../features/sales/saleErrorMessage";
import { AMOUNT_REQUIRED, DATE_FUTURE, DATE_REQUIRED, EXPENSE_FAILED } from "./expenseText";
import { useMoreDeps } from "./moreDeps";

export interface ExpenseDraft {
  amount: number | null;
  /** « AAAA-MM-JJ », le jour métier par défaut. */
  spentOn: string;
  note: string;
}

export const emptyExpense = (today: string): ExpenseDraft => ({
  amount: null,
  spentOn: today,
  note: "",
});

export interface ExpenseProblems {
  amount?: string;
  date?: string;
}

export function expenseProblems(draft: ExpenseDraft, today: string): ExpenseProblems {
  const problems: ExpenseProblems = {};
  if (draft.amount === null || draft.amount <= 0) problems.amount = AMOUNT_REQUIRED;
  if (draft.spentOn === "") problems.date = DATE_REQUIRED;
  else if (draft.spentOn > today) problems.date = DATE_FUTURE;
  return problems;
}

/**
 * Envoi d'une dépense (P5) : montant, date, notes — **sans catégorie** (le serveur la range
 * dans « Divers », B8) ni mode de paiement (espèces par défaut). Coupure → « Connexion
 * nécessaire » ; refus de l'API → son message. La saisie reste.
 */
export function useExpenseSubmit(
  shopId: string,
  today: string,
  onRecorded: (expense: Expense) => void,
) {
  const { expenses } = useMoreDeps();
  const [submitting, setSubmitting] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [fatal, setFatal] = useState<unknown>(null);
  if (fatal !== null) throw asError(fatal);

  const submit = async (draft: ExpenseDraft) => {
    if (submitting) return;
    setShowErrors(true);
    const problems = expenseProblems(draft, today);
    if (draft.amount === null || Object.keys(problems).length > 0) {
      setMessage(problems.amount ?? problems.date ?? null);
      return;
    }
    setMessage(null);
    setSubmitting(true);
    try {
      const note = draft.note.trim();
      onRecorded(
        await expenses.record(shopId, {
          amount: draft.amount,
          spent_on: draft.spentOn,
          description: note === "" ? null : note,
        }),
      );
    } catch (error) {
      try {
        if (error instanceof NetworkError) setMessage(OFFLINE_MESSAGE);
        else if (error instanceof ApiError) setMessage(`${EXPENSE_FAILED} : ${error.message}`);
        else throw asError(error);
      } catch (unexpected) {
        setFatal(unexpected);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return { submit, submitting, showErrors, message };
}
