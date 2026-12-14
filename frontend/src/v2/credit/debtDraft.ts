/**
 * « Ajouter une dette » (G2) : contrôles avant envoi et corps de `POST /receivables`
 * (créance ancienne de la v1, sans vendeur responsable ni conditions — retirés exprès).
 */
import type { LegacyReceivableCreate } from "../../core/gateways/receivablesContract";
import type { SaleCustomerInput } from "../../core/gateways/salesContract";
import { normalizePhone } from "../../features/sales/phone";
import { EMPTY_PICK, type CustomerPick } from "./customerPick";
import { AMOUNT_REQUIRED, CUSTOMER_REQUIRED } from "./creditText";

export interface DebtDraft {
  customer: CustomerPick;
  /** Nouveau client seulement ; vide = absent. */
  phone: string;
  amount: number | null;
  openedOn: string;
  note: string;
}

export interface DebtProblems {
  customer?: string;
  phone?: string;
  amount?: string;
  date?: string;
}

export const NAME_REQUIRED = "Le nom du client est vide";
export const PHONE_INVALID = "Le téléphone doit avoir 9 chiffres";
export const DATE_REQUIRED = "La date est vide";
export const DATE_IN_FUTURE = "Une date dans le futur est refusée";
/** Description envoyée au serveur quand la note est vide (le serveur l'exige). */
export const DEFAULT_DEBT_NOTE = "Dette ajoutée à la main";

export const emptyDebt = (today: string): DebtDraft => ({
  customer: EMPTY_PICK,
  phone: "",
  amount: null,
  openedOn: today,
  note: "",
});

export function debtProblems(draft: DebtDraft, today: string): DebtProblems {
  const problems: DebtProblems = {};
  const { customer } = draft;
  if (!customer.chosen) problems.customer = CUSTOMER_REQUIRED;
  else if (customer.existing === null && customer.name.trim() === "") {
    problems.customer = NAME_REQUIRED;
  }
  if (customer.chosen && customer.existing === null && draft.phone.trim() !== "") {
    if (normalizePhone(draft.phone) === null) problems.phone = PHONE_INVALID;
  }
  if (draft.amount === null || draft.amount <= 0) problems.amount = AMOUNT_REQUIRED;
  if (draft.openedOn === "") problems.date = DATE_REQUIRED;
  else if (draft.openedOn > today) problems.date = DATE_IN_FUTURE;
  return problems;
}

function customerInput(draft: DebtDraft): SaleCustomerInput {
  const { customer } = draft;
  if (!customer.chosen) throw new Error("debtBody : client absent (contrôles contournés)");
  if (customer.existing !== null) return { ...customer.existing };
  const raw = draft.phone.trim();
  const phone = raw === "" ? null : normalizePhone(raw);
  if (raw !== "" && phone === null) {
    throw new Error("debtBody : téléphone invalide (contrôles contournés)");
  }
  return { id: null, name: customer.name.trim(), phone, kind: "individual" };
}

export function debtBody(draft: DebtDraft, id: string): LegacyReceivableCreate {
  if (draft.amount === null) throw new Error("debtBody : montant vide (contrôles contournés)");
  const note = draft.note.trim();
  return {
    id,
    customer: customerInput(draft),
    amount: draft.amount,
    opened_on: draft.openedOn,
    description: note === "" ? DEFAULT_DEBT_NOTE : note,
  };
}
