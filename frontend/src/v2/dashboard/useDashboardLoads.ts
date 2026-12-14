/**
 * Lectures du Tableau de bord v2 (RG-T25 : aucun chiffre en cache ; hors connexion, rien n'est
 * montré). Chaque bloc se lit à part : un bloc en panne n'efface pas les autres.
 */
import type { ExpensePage } from "../../core/gateways/expensesContract";
import type {
  Dashboard,
  Margins,
  PeriodOut,
  PeriodQuery,
  Series,
} from "../../core/gateways/reportingContract";
import type { StockMatrix } from "../../core/gateways/stockContract";
import { addDays } from "../../features/expenses/businessDay";
import { useHomeLoad, type HomeLoad } from "../home/useHomeLoad";
import { useDashboardDeps, type SellersReport, type TopFabrics } from "./dashboardDeps";
import { queryKey } from "./dashboardNav";

/** Jours montrés par les barres (T0 : « Ventes des 7 derniers jours »). */
export const WEEK_DAYS = 7;

/** `GET /dashboard?period=…` : chiffres de la période (gérant seul). */
export function useDashboardFigures(shopId: string, query: PeriodQuery): HomeLoad<Dashboard> {
  const { reporting } = useDashboardDeps();
  return useHomeLoad(`v2-dashboard:${shopId}:${queryKey(query)}`, () =>
    reporting.dashboard(shopId, query),
  );
}

/** Ventes jour par jour des 7 derniers jours (aujourd'hui compris), quelle que soit la période. */
export function useWeekSeries(shopId: string, today: string): HomeLoad<Series> {
  const { reporting } = useDashboardDeps();
  const from = addDays(today, -(WEEK_DAYS - 1));
  return useHomeLoad(`v2-dashboard-week:${shopId}:${from}:${today}`, async () => {
    const found = await reporting.dashboard(shopId, { period: "custom", from, to: today });
    if (found.series === null) {
      throw new Error(`Série jour par jour absente du ${from} au ${today}`);
    }
    return found.series;
  });
}

export interface StockCounts {
  out: number;
  low: number;
}

/** Ruptures et stocks bas de la matrice du gérant (toute la boutique). */
export function stockCounts(matrix: StockMatrix): StockCounts {
  const out = matrix.items.filter((row) => row.stock_status === "out").length;
  const low = matrix.items.filter((row) => row.stock_status === "low").length;
  return { out, low };
}

export function useStockCounts(shopId: string): HomeLoad<StockCounts> {
  const { stock } = useDashboardDeps();
  return useHomeLoad(`v2-dashboard-stock:${shopId}`, async () =>
    stockCounts(await stock.matrix(shopId, { text: "", locationId: null, sort: "name" })),
  );
}

export interface SupplierDue {
  total: number;
  /** Noms des fournisseurs à qui il reste quelque chose à payer, dans l'ordre servi. */
  names: string[];
}

export function useSupplierDue(shopId: string): HomeLoad<SupplierDue> {
  const { suppliers } = useDashboardDeps();
  return useHomeLoad(`v2-dashboard-suppliers:${shopId}`, async () => {
    const owed = (await suppliers(shopId)).filter((supplier) => supplier.balance > 0);
    return {
      total: owed.reduce((sum, supplier) => sum + supplier.balance, 0),
      names: owed.map((supplier) => supplier.name),
    };
  });
}

/** Dépenses de la période servie (`GET /expenses?from&to`) ; `null` tant que la période n'est pas lue. */
export function usePeriodExpenses(
  shopId: string,
  period: PeriodOut | null,
): HomeLoad<ExpensePage | null> {
  const { expenses } = useDashboardDeps();
  const range = period === null ? "none" : `${period.first_day}:${period.last_day}`;
  return useHomeLoad(`v2-dashboard-expenses:${shopId}:${range}`, () =>
    period === null
      ? Promise.resolve(null)
      : expenses.list(shopId, { from: period.first_day, to: period.last_day }),
  );
}

export function useSellers(shopId: string, query: PeriodQuery): HomeLoad<SellersReport> {
  const { sellers } = useDashboardDeps();
  return useHomeLoad(`v2-dashboard-sellers:${shopId}:${queryKey(query)}`, () =>
    sellers(shopId, query),
  );
}

export function useTopFabrics(shopId: string, query: PeriodQuery): HomeLoad<TopFabrics> {
  const { topFabrics } = useDashboardDeps();
  return useHomeLoad(`v2-dashboard-fabrics:${shopId}:${queryKey(query)}`, () =>
    topFabrics(shopId, query),
  );
}

export function useMargins(shopId: string, query: PeriodQuery): HomeLoad<Margins> {
  const { reporting } = useDashboardDeps();
  return useHomeLoad(`v2-dashboard-margins:${shopId}:${queryKey(query)}`, () =>
    reporting.margins(shopId, query),
  );
}
