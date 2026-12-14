/**
 * Lignes de texte du Tableau de bord v2 tirées des lectures (dépenses, À regarder, barres) :
 * fonctions pures, testées à part, hors des composants (Fast Refresh).
 */
import type { ExpensePage } from "../../core/gateways/expensesContract";
import type { Series } from "../../core/gateways/reportingContract";
import { FIGURES_OFFLINE } from "../../features/dashboard/FiguresOffline";
import { formatMoney } from "../../shared/format";
import type { Load } from "../home/useHomeLoad";
import { NO_EXPENSE, NOTHING_TO_PAY, READING, UNAVAILABLE } from "./dashboardText";
import type { SupplierDue } from "./useDashboardLoads";

/** « Électricité (ENEO), loyer de décembre » : les notes des dépenses valables, ou l'absence. */
export function expenseNotes(page: ExpensePage): string {
  const notes = page.items
    .filter((item) => item.status === "valid" && item.description !== null)
    .map((item) => (item.description ?? "").trim())
    .filter((note) => note !== "");
  return notes.length === 0 ? NO_EXPENSE : notes.join(", ");
}

/** Sous-titre d'un bloc pas encore prêt ; le bloc en panne le dit sans effacer les autres. */
export function pendingText(load: Exclude<Load<unknown>, { status: "ready" }>): string {
  switch (load.status) {
    case "loading":
      return READING;
    case "offline":
      return FIGURES_OFFLINE;
    case "failed":
      return `${UNAVAILABLE} : ${load.error.message}`;
  }
}

/** Noms à payer : deux au plus, puis « +N ». */
export function suppliersLine(due: SupplierDue): string {
  if (due.names.length === 0) return NOTHING_TO_PAY;
  const [first, second, ...rest] = due.names;
  const shown = [first, second].filter((name): name is string => name !== undefined);
  return rest.length === 0 ? shown.join(", ") : `${shown.join(", ")} +${String(rest.length)}`;
}

type SeriesPoint = Series["points"][number];

const SHORT_DAY = new Intl.DateTimeFormat("fr-FR", { weekday: "short", timeZone: "UTC" });
const LONG_DAY = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

function instant(day: string): Date {
  const date = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) throw new Error(`Jour invalide : « ${day} »`);
  return date;
}

/** « Ven », « Sam » : le jour en trois lettres, majuscule initiale, sans point. */
export function shortDay(day: string): string {
  const text = SHORT_DAY.format(instant(day)).replace(".", "");
  return text.charAt(0).toLocaleUpperCase("fr-FR") + text.slice(1);
}

/** « Vendredi 6 novembre : 42 000 FCFA » (nom accessible de la barre, lu sans le dessin). */
export function barName(point: SeriesPoint): string {
  const text = LONG_DAY.format(instant(point.day));
  return `${text.charAt(0).toLocaleUpperCase("fr-FR")}${text.slice(1)} : ${formatMoney(point.sales)}`;
}
