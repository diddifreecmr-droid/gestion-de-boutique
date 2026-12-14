/**
 * Contrôles de la vente entière avant l'envoi (le serveur reste juge) : carte ouverte complète
 * validée d'office, carte incomplète bloquante, numéro du client (Mobile Money, crédit), nom
 * obligatoire au crédit, acompte. Les messages se
 * posent sous le champ concerné ; `FIX_FIELDS` coiffe le tout (`role="alert"`).
 */
import { formatMoney } from "../../shared/format";
import { normalizePhone } from "../../features/sales/phone";
import { asksPhone, lineComplete, saleTotal, type V2SaleDraft } from "./saleDraft";

export const FIX_FIELDS = "La vente n'est pas enregistrée : corrigez les champs signalés.";
export const NO_LINE = "Ajoutez au moins un article.";
export const OPEN_LINE_INCOMPLETE =
  "Complétez l'article en cours (longueur et prix) avant de valider.";
export const NAME_REQUIRED = "Le nom du client est obligatoire pour une vente à crédit.";
export const PHONE_INVALID = "Le téléphone doit avoir 9 chiffres (ex. 6 90 00 00 00)";

export interface SaleIssues {
  /** Message d'ensemble (aucun article, carte incomplète) ; absent si les champs suffisent. */
  summary?: string;
  customerName?: string;
  customerPhone?: string;
  deposit?: string;
}

/** Téléphone facultatif : vide ou 9 chiffres. */
export function phoneIssue(phone: string): string | undefined {
  if (phone.trim() === "") return undefined;
  return normalizePhone(phone) === null ? PHONE_INVALID : undefined;
}

export function depositIssue(deposit: number | null, total: number): string | undefined {
  if (deposit !== null && deposit > total) {
    return `L'acompte dépasse le montant de la vente (${formatMoney(total)})`;
  }
  return undefined;
}

export function saleIssues(draft: V2SaleDraft): SaleIssues {
  const issues: SaleIssues = {};
  if (draft.lines.length === 0) issues.summary = NO_LINE;
  const open = draft.lines.find((line) => line.key === draft.openKey);
  if (open !== undefined && !lineComplete(open)) issues.summary = OPEN_LINE_INCOMPLETE;
  if (asksPhone(draft.payment)) {
    const phone = phoneIssue(draft.customer.phone);
    if (phone !== undefined) issues.customerPhone = phone;
  }
  if (draft.payment === "credit") {
    if (draft.customer.name.trim() === "") issues.customerName = NAME_REQUIRED;
    const deposit = depositIssue(draft.deposit, saleTotal(draft.lines));
    if (deposit !== undefined) issues.deposit = deposit;
  }
  return issues;
}

export function blocking(issues: SaleIssues): boolean {
  return Object.values(issues).some((issue) => issue !== undefined);
}
