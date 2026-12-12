/** Période des Dépenses v2 (P5) : un mois civil, « Ce mois » par défaut, mois par mois. */
import { addDays, monthStart } from "../../features/expenses/businessDay";
import { THIS_MONTH } from "./expenseText";

export interface Month {
  year: number;
  /** 1 à 12. */
  month: number;
}

const MONTH_FORMAT = new Intl.DateTimeFormat("fr-FR", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function check(value: Month): void {
  if (!Number.isSafeInteger(value.year) || !Number.isSafeInteger(value.month)) {
    throw new Error(`Mois invalide : ${JSON.stringify(value)}`);
  }
  if (value.month < 1 || value.month > 12)
    throw new Error(`Mois hors de 1 à 12 : ${String(value.month)}`);
}

/** Le mois d'un jour métier « AAAA-MM-JJ ». */
export function monthOf(day: string): Month {
  const match = /^(\d{4})-(\d{2})-\d{2}$/.exec(day);
  if (match === null) throw new Error(`monthOf : jour invalide « ${day} »`);
  const value = { year: Number(match[1]), month: Number(match[2]) };
  check(value);
  return value;
}

export function shiftMonth(value: Month, delta: 1 | -1): Month {
  check(value);
  const index = value.year * 12 + (value.month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export const sameMonth = (a: Month, b: Month) => a.year === b.year && a.month === b.month;

/** Bornes « AAAA-MM-JJ » du mois : du 1er au dernier jour. */
export function monthBounds(value: Month): { from: string; to: string } {
  check(value);
  const from = `${String(value.year)}-${String(value.month).padStart(2, "0")}-01`;
  const next = shiftMonth(value, 1);
  const nextStart = monthStart(`${String(next.year)}-${String(next.month).padStart(2, "0")}-01`);
  return { from, to: addDays(nextStart, -1) };
}

/** « Ce mois » pour le mois en cours, sinon « Novembre 2026 » (majuscule initiale). */
export function monthLabel(value: Month, today: Month): string {
  if (sameMonth(value, today)) return THIS_MONTH;
  const text = MONTH_FORMAT.format(new Date(Date.UTC(value.year, value.month - 1, 1)));
  return text.charAt(0).toLocaleUpperCase("fr-FR") + text.slice(1);
}

/** « Décembre » : le nom du mois seul, pour la ligne du total. */
export function monthName(value: Month): string {
  check(value);
  const text = new Intl.DateTimeFormat("fr-FR", { month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(value.year, value.month - 1, 1)),
  );
  return text.charAt(0).toLocaleUpperCase("fr-FR") + text.slice(1);
}
