/**
 * Liste du gérant (G0) : `GET /receivables?status=open` donne une ligne par **créance** ; la
 * liste v2 montre une ligne par **client** (reste total, depuis quand, dernier versement),
 * triée par reste décroissant. Un client soldé n'y figure pas.
 */
import type { Receivable } from "../../core/gateways/receivablesContract";

export interface CustomerBalance {
  id: string;
  name: string;
  /** `null` : client sans numéro (B11). */
  phone: string | null;
  /** Somme des restes de ses créances en cours. */
  due: number;
  /** Ancienneté de sa plus vieille créance en cours. */
  sinceDays: number;
  lastPaymentOn: string | null;
  /** Ses créances en cours, de la plus ancienne à la plus récente. */
  credits: Receivable[];
}

const later = (a: string | null, b: string | null) =>
  a === null ? b : b === null ? a : a > b ? a : b;

export function customerBalances(items: readonly Receivable[]): CustomerBalance[] {
  const byCustomer = new Map<string, CustomerBalance>();
  for (const item of items) {
    if (item.status !== "open") continue;
    const found = byCustomer.get(item.customer.id);
    if (found === undefined) {
      byCustomer.set(item.customer.id, {
        id: item.customer.id,
        name: item.customer.name,
        phone: item.customer.phone,
        due: item.remaining,
        sinceDays: item.seniority_days,
        lastPaymentOn: item.last_installment_on,
        credits: [item],
      });
      continue;
    }
    found.due += item.remaining;
    found.sinceDays = Math.max(found.sinceDays, item.seniority_days);
    found.lastPaymentOn = later(found.lastPaymentOn, item.last_installment_on);
    found.credits.push(item);
  }
  const balances = [...byCustomer.values()];
  for (const balance of balances) {
    balance.credits.sort((a, b) => a.opened_on.localeCompare(b.opened_on));
  }
  return balances.sort((a, b) => b.due - a.due || a.name.localeCompare(b.name, "fr"));
}

const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("fr");

/** Recherche dans la liste chargée : nom ou téléphone (chiffres seuls comparés). */
export function matchesQuery(balance: CustomerBalance, query: string): boolean {
  const q = query.trim();
  if (q === "") return true;
  const digits = q.replace(/\D/g, "");
  if (digits !== "" && digits === q.replace(/\s/g, "")) {
    return balance.phone !== null && balance.phone.replace(/\D/g, "").includes(digits);
  }
  return fold(balance.name).includes(fold(q));
}
