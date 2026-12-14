/**
 * Contrôles de l'arrivage entier avant l'envoi (étape 4) : fournisseur, date, au moins un
 * tissu, carte ouverte complète, coûts, acompte. Le serveur reste juge ; ces messages disent
 * tout de suite quoi corriger, sous le champ ou en tête (`summary`).
 */
import { dateProblem } from "../../../features/expenses/businessDay";
import { arrivalCosting } from "./arrivalCosting";
import { arrivalLineComplete, type ArrivalDraft } from "./arrivalDraft";
import {
  COST_AMOUNT_REQUIRED,
  DEPOSIT_TOO_HIGH,
  FIX_FIELDS,
  SUPPLIER_REQUIRED,
} from "./arrivalText";
import { ARRIVAL_VOCAB, type ArrivalVocab } from "./arrivalVocab";

export interface ArrivalIssues {
  supplier?: string;
  date?: string;
  costAmount?: string;
  deposit?: string;
  /** Message d'ensemble (en tête, `role="alert"`). */
  summary?: string;
}

export function arrivalIssues(
  draft: ArrivalDraft,
  today: string,
  vocab: ArrivalVocab = ARRIVAL_VOCAB.meter,
): ArrivalIssues {
  const issues: ArrivalIssues = {};
  if (draft.supplier === null) issues.supplier = SUPPLIER_REQUIRED;
  const date = dateProblem(draft.date, today, true);
  if (date !== undefined) issues.date = date;
  if (draft.costNote.trim() !== "" && draft.costAmount === null) {
    issues.costAmount = COST_AMOUNT_REQUIRED;
  }
  const open = draft.lines.find((line) => line.key === draft.openKey);
  if (draft.lines.length === 0) issues.summary = vocab.noLine;
  else if (open !== undefined && !arrivalLineComplete(open)) {
    issues.summary = vocab.openLineIncomplete;
  } else if (draft.payment === "credit") {
    const total = arrivalCosting(draft.lines, draft.costAmount ?? 0).total;
    if ((draft.deposit ?? 0) > total) issues.deposit = DEPOSIT_TOO_HIGH;
  }
  if (
    issues.summary === undefined &&
    (issues.supplier !== undefined ||
      issues.date !== undefined ||
      issues.costAmount !== undefined ||
      issues.deposit !== undefined)
  ) {
    issues.summary = FIX_FIELDS;
  }
  return issues;
}

export function blocking(issues: ArrivalIssues): boolean {
  return issues.summary !== undefined;
}
