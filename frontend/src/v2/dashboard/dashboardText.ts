/** Textes du Tableau de bord v2 (docs/parcours/tableau-de-bord.md, T0 à T5 bis, D0). */
import type { PeriodOut } from "../../core/gateways/reportingContract";
import { count } from "../../features/dashboard/homeText";
import { formatDate, MINUS, NBSP } from "../../shared/format";

export const DASHBOARD_TITLE = "Tableau de bord";
export const PERIOD_LABEL = "Période";
export const PERIOD_SHEET_TITLE = "Période";
export const PERIOD_CUSTOM = "Choisir des dates";
export const PERIOD_FROM = "Du";
export const PERIOD_TO = "Au";
export const PERIOD_APPLY = "Voir cette période";
export const PERIOD_CLOSE = "Fermer";

/* Chiffres. */
export const SOLD = "Vendu";
export const COLLECTED = "Encaissé";
export const MARGIN = "Marge";
export const FIGURES_LABEL = "Chiffres de la période";
export const FIGURES_LOADING = "Lecture des chiffres…";
export const FIGURES_FAILED = "Chiffres indisponibles";

/* Ventes des 7 derniers jours. */
export const WEEK_TITLE = "Ventes des 7 derniers jours";
export const WEEK_UNIT = "en FCFA";
export const WEEK_HINT = "Hauteur de chaque barre = total vendu ce jour-là.";
export const WEEK_LOADING = "Lecture des 7 derniers jours…";
export const WEEK_FAILED = "Ventes des 7 derniers jours indisponibles";

/* À regarder. */
export const WATCH_TITLE = "À regarder";
export const FLAGGED_ROW = "Ventes annulées";
export const STOCK_ROW = "Stock à surveiller";
export const RECEIVABLES_ROW = "À recevoir des clients";
export const SUPPLIERS_ROW = "À payer aux fournisseurs";
export const RECEIVABLES_OFF = "Non suivi";
export const NOTHING_TO_PAY = "Rien à payer";
export const NO_STOCK_ALERT = "Rien à signaler";
export const READING = "Lecture…";
export const UNAVAILABLE = "Indisponible";

/* Dépenses. */
export const EXPENSES_TITLE = "Dépenses";
export const ADD_EXPENSE = "Ajouter une dépense";
export const NO_EXPENSE = "Aucune dépense notée";
export const EXPENSES_FAILED = "Dépenses indisponibles";
export const EXPENSES_LOADING = "Lecture des dépenses…";
export const AMOUNT_LABEL = "Montant";
export const DATE_LABEL = "Date";
export const NOTE_LABEL = "Notes (facultatif)";
export const SUBMIT_EXPENSE = "Enregistrer la dépense";
export const AMOUNT_REQUIRED = "Le montant est vide";
export const DATE_REQUIRED = "La date est vide";
export const DATE_FUTURE = "Une date dans le futur est refusée";
export const EXPENSE_FAILED = "Dépense refusée";
export const recordedTitle = (amount: string) => `Dépense enregistrée : ${amount}`;
export const recordedDetail = (date: string, note: string | null) =>
  note === null ? `Le ${date}.` : `Le ${date} · ${note}.`;

/* Détails. */
export const SOLD_DETAIL_TITLE = "Vendu";
export const BY_SALE = "Par vente";
export const BY_SELLER = "Par vendeur";
export const GROUP_LABEL = "Regrouper les ventes";
export const MARGIN_DETAIL_TITLE = "Marge par tissu";
export const COST = "Coût";
export const FLAGGED_TITLE = "Ventes annulées";
export const NO_SALE = "Aucune vente sur la période";
export const NO_FLAGGED = "Aucune vente annulée sur la période";
export const NO_MARGIN = "Aucune vente sur la période";
export const SELLERS_TITLE = "Ventes par vendeur";
export const TOP_FABRICS_TITLE = "Tissus les plus vendus";
export const NO_SELLER = "Aucune vente sur la période";
export const NO_FABRIC = "Aucun tissu vendu sur la période";
export const DETAIL_LOADING = "Lecture du détail…";
export const DETAIL_FAILED = "Détail indisponible";
export const UNKNOWN_SELLER = "Vendeur inconnu";
export const FLAGGED_BADGE = "Annulée";

export const salesText = (n: number) => count(n, "vente", "ventes", "Aucune vente");
export const flaggedText = (n: number) =>
  count(n, "vente annulée", "ventes annulées", "Aucune vente annulée");
export const customersText = (n: number) => count(n, "client", "clients", "Aucun client");
export const colorsText = (n: number) => count(n, "couleur", "couleurs");

/** « 1 rupture · 2 stocks bas », « Rien à signaler ». */
export function stockWatchText(out: number, low: number): string {
  const parts = [
    ...(out > 0 ? [count(out, "rupture", "ruptures")] : []),
    ...(low > 0 ? [count(low, "stock bas", "stocks bas")] : []),
  ];
  return parts.length === 0 ? NO_STOCK_ALERT : parts.join(" · ");
}

/**
 * Puce de comparaison (ordinateur) : « + 12 % par rapport à hier », « 0 % par rapport à hier ».
 * `reference` est la fin de phrase servie par `comparison` (« par rapport à hier »).
 */
export function changeChip(change: number, reference: string): string {
  if (!Number.isSafeInteger(change)) throw new Error(`Variation non entière : ${String(change)}`);
  const amount = `${String(Math.abs(change))}${NBSP}% ${reference}`;
  if (change === 0) return amount;
  return `${change > 0 ? "+" : MINUS}${NBSP}${amount}`;
}

/** « Signalée par Issa le 11/11/2026 », suivi du motif s'il existe. */
export function flaggedBy(name: string, day: string, reason: string | null): string {
  const base = `Signalée par ${name} le ${formatDate(day)}`;
  return reason === null || reason.trim() === "" ? base : `${base} · ${reason}`;
}

/** « Le 11/11/2026 » ou « Du 05/11/2026 au 11/11/2026 » (période servie). */
export function periodDates(period: PeriodOut): string {
  if (period.days === 1) return `Le ${formatDate(period.first_day)}`;
  return `Du ${formatDate(period.first_day)} au ${formatDate(period.last_day)}`;
}
