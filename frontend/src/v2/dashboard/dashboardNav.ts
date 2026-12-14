/**
 * Adresse du Tableau de bord v2 (`/v2/s/{id}/tableau-de-bord`) : la période (`?periode=hier`,
 * `?periode=dates&du=…&au=…`) et l'écran ouvert (`&vue=vendu`, `&par=vendeur`) y sont, si bien
 * que le bouton retour du téléphone revient du détail au tableau de bord (T2 à T5).
 */
import { useSearchParams } from "react-router";
import type { PeriodQuery } from "../../core/gateways/reportingContract";
import { addDays } from "../../features/expenses/businessDay";
import { formatDate } from "../../shared/format";

export const PERIOD_PARAM = "periode";
export const FROM_PARAM = "du";
export const TO_PARAM = "au";
export const VIEW_PARAM = "vue";
export const GROUP_PARAM = "par";

/** Périodes de la fenêtre T1, dans l'ordre d'affichage. */
export const PERIOD_KEYS = ["today", "yesterday", "last7", "month", "custom"] as const;
export type PeriodKey = (typeof PERIOD_KEYS)[number];

const PERIOD_CODES: Readonly<Record<PeriodKey, string>> = {
  today: "aujourdhui",
  yesterday: "hier",
  last7: "7-jours",
  month: "mois",
  custom: "dates",
};

export const PERIOD_NAMES: Readonly<Record<PeriodKey, string>> = {
  today: "Aujourd'hui",
  yesterday: "Hier",
  last7: "7 derniers jours",
  month: "Ce mois",
  custom: "Choisir des dates",
};

export const VIEWS = ["sold", "margin", "flagged", "expense"] as const;
export type DashboardView = (typeof VIEWS)[number];
const VIEW_CODES: Readonly<Record<DashboardView, string>> = {
  sold: "vendu",
  margin: "marge",
  flagged: "annulees",
  expense: "depense",
};

export type SoldGroup = "sale" | "seller";
const GROUP_CODES: Readonly<Record<SoldGroup, string>> = { sale: "vente", seller: "vendeur" };

/** Période choisie ; `from` / `to` ne servent qu'aux dates précises. */
export interface PeriodChoice {
  key: PeriodKey;
  from: string;
  to: string;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;

function decode<K extends string>(codes: Readonly<Record<K, string>>, value: string, what: string) {
  const found = (Object.keys(codes) as K[]).find((key) => codes[key] === value);
  if (found === undefined)
    throw new Error(`${what} : valeur inconnue dans l'adresse, « ${value} »`);
  return found;
}

/** Période de l'adresse ; « Aujourd'hui » sans paramètre. Une valeur inconnue est refusée. */
export function readChoice(params: URLSearchParams): PeriodChoice {
  const code = params.get(PERIOD_PARAM);
  const key = code === null ? "today" : decode(PERIOD_CODES, code, "Période");
  const from = params.get(FROM_PARAM) ?? "";
  const to = params.get(TO_PARAM) ?? "";
  if (key === "custom" && (!DAY.test(from) || !DAY.test(to))) {
    throw new Error(`Dates illisibles dans l'adresse : « ${from} », « ${to} »`);
  }
  return { key, from, to };
}

export function readView(params: URLSearchParams): DashboardView | null {
  const code = params.get(VIEW_PARAM);
  return code === null ? null : decode(VIEW_CODES, code, "Écran");
}

export function readGroup(params: URLSearchParams): SoldGroup {
  const code = params.get(GROUP_PARAM);
  return code === null ? "sale" : decode(GROUP_CODES, code, "Regroupement");
}

/** Requête envoyée au serveur ; « 7 derniers jours » = période libre finissant aujourd'hui. */
export function periodQuery(choice: PeriodChoice, today: string): PeriodQuery {
  switch (choice.key) {
    case "today":
    case "yesterday":
    case "month":
      return { period: choice.key };
    case "last7":
      return { period: "custom", from: addDays(today, -6), to: today };
    case "custom":
      return { period: "custom", from: choice.from, to: choice.to };
  }
}

/** Clé stable d'une requête (relecture quand la période change). */
export function queryKey(query: PeriodQuery): string {
  return query.period === "custom" ? `custom:${query.from}:${query.to}` : query.period;
}

/** « Aujourd'hui », « 7 derniers jours », « Du 01/11/2026 au 11/11/2026 ». */
export function choiceLabel(choice: PeriodChoice): string {
  if (choice.key !== "custom") return PERIOD_NAMES[choice.key];
  return `Du ${formatDate(choice.from)} au ${formatDate(choice.to)}`;
}

function choiceParams(choice: PeriodChoice): Record<string, string> {
  if (choice.key === "today") return {};
  if (choice.key !== "custom") return { [PERIOD_PARAM]: PERIOD_CODES[choice.key] };
  return { [PERIOD_PARAM]: PERIOD_CODES.custom, [FROM_PARAM]: choice.from, [TO_PARAM]: choice.to };
}

export interface DashboardNav {
  choice: PeriodChoice;
  view: DashboardView | null;
  group: SoldGroup;
  /** Nouvelle période (fenêtre T1) ; les dates précises doivent être valables. */
  choose: (choice: PeriodChoice) => void;
  open: (view: DashboardView) => void;
  /** Regroupement du détail « Vendu » (T2 ↔ T2 bis), sans nouvelle entrée d'historique. */
  regroup: (group: SoldGroup) => void;
  /** Retour au tableau de bord, sur la même période. */
  close: () => void;
}

export function useDashboardNav(): DashboardNav {
  const [params, setParams] = useSearchParams();
  const choice = readChoice(params);
  const view = readView(params);
  const group = readGroup(params);
  const go = (next: Record<string, string>, replace = false) => {
    setParams(next, { replace });
  };
  return {
    choice,
    view,
    group,
    choose: (next) => {
      go(choiceParams(next), true);
    },
    open: (next) => {
      go({ ...choiceParams(choice), [VIEW_PARAM]: VIEW_CODES[next] });
    },
    regroup: (next) => {
      go(
        {
          ...choiceParams(choice),
          [VIEW_PARAM]: VIEW_CODES.sold,
          [GROUP_PARAM]: GROUP_CODES[next],
        },
        true,
      );
    },
    close: () => {
      go(choiceParams(choice));
    },
  };
}
