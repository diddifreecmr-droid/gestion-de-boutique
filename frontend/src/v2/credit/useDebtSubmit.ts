import { useState } from "react";
import { ApiError, NetworkError } from "../../core/api/errors";
import type { Receivable } from "../../core/gateways/receivablesContract";
import { asError } from "../../features/sales/asError";
import { useCreditDeps } from "./creditDeps";
import { DEBT_FAILED, DEBT_OFFLINE } from "./creditText";
import { debtBody, debtProblems, type DebtDraft } from "./debtDraft";

/**
 * Envoi d'une dette (`POST /receivables`, créance ancienne) avec un `id` client idempotent :
 * un double appui n'enregistre pas deux dettes. Coupure → « Connexion nécessaire » ; refus →
 * son message ; la saisie reste. Une erreur hors contrat est relancée (fail-fast).
 */
export function useDebtSubmit(
  shopId: string,
  today: string,
  onRecorded: (receivable: Receivable) => void,
) {
  const { gateway } = useCreditDeps();
  const [id] = useState(() => crypto.randomUUID());
  const [submitting, setSubmitting] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [fatal, setFatal] = useState<unknown>(null);
  if (fatal !== null) throw asError(fatal);

  const submit = async (draft: DebtDraft) => {
    if (submitting) return;
    setShowErrors(true);
    const problems = debtProblems(draft, today);
    const first = problems.customer ?? problems.phone ?? problems.amount ?? problems.date;
    if (first !== undefined) {
      setMessage(first);
      return;
    }
    setMessage(null);
    setSubmitting(true);
    try {
      onRecorded(await gateway.recordLegacy(shopId, debtBody(draft, id)));
    } catch (error) {
      if (error instanceof NetworkError) setMessage(DEBT_OFFLINE);
      else if (error instanceof ApiError) setMessage(`${DEBT_FAILED} : ${error.message}`);
      else setFatal(error);
    } finally {
      setSubmitting(false);
    }
  };

  return { submit, submitting, showErrors, message };
}
