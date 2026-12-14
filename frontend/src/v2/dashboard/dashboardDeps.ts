/**
 * Passerelles du Tableau de bord v2 (T14 à T16) : les passerelles réelles de la v1 (tableau,
 * marges, dépenses, ventes, stock) et les appels que la v1 ne connaît pas encore : ventes par
 * vendeur et tissus les plus vendus (B9), ventes signalées annulées (B3, `GET /sales?flagged`)
 * et fournisseurs avec leur reste dû (B5). Rien n'est avalé : `ApiError` et `NetworkError`
 * remontent à l'écran.
 */
import { createContext, useContext } from "react";
import type { components } from "../../core/api/schema.gen";
import type { ExpensesGateway } from "../../core/gateways/expensesContract";
import { createHttpExpenses } from "../../core/gateways/httpExpenses";
import { createHttpReporting, periodParams } from "../../core/gateways/httpReporting";
import { createHttpSales } from "../../core/gateways/httpSales";
import { createHttpStock } from "../../core/gateways/httpStock";
import type { PeriodQuery, ReportingGateway } from "../../core/gateways/reportingContract";
import type { SalePage, SalesGateway } from "../../core/gateways/salesContract";
import type { StockGateway } from "../../core/gateways/stockContract";
import type { AppServices } from "../../core/services/createServices";

type Schemas = components["schemas"];

export type SellersReport = Schemas["SellersResponse"];
export type SellerFigures = Schemas["SellerOut"];
export type TopFabrics = Schemas["TopFabricsResponse"];
export type TopFabric = Schemas["TopFabricOut"];
export type SupplierAccount = Schemas["SupplierAccountResponse"];

const SELLERS = "/api/v1/shops/{shop_id}/dashboard/sellers";
const TOP_FABRICS = "/api/v1/shops/{shop_id}/dashboard/top-fabrics";
const SALES = "/api/v1/shops/{shop_id}/sales";
const SUPPLIERS = "/api/v1/shops/{shop_id}/suppliers";

/** Tissus les plus vendus affichés sur ordinateur (D0). */
export const TOP_FABRICS_LIMIT = 5;

export interface DashboardDeps {
  reporting: ReportingGateway;
  expenses: ExpensesGateway;
  sales: SalesGateway;
  stock: StockGateway;
  /** `GET /dashboard/sellers` : ventes par vendeur sur la période (gérant seul). */
  sellers: (shopId: string, period: PeriodQuery) => Promise<SellersReport>;
  /** `GET /dashboard/top-fabrics` : tissus les plus vendus sur la période. */
  topFabrics: (shopId: string, period: PeriodQuery) => Promise<TopFabrics>;
  /** `GET /sales?flagged=true` : ventes signalées annulées par les vendeurs, datées de la période. */
  flaggedSales: (
    shopId: string,
    from: string,
    to: string,
    cursor: string | null,
  ) => Promise<SalePage>;
  /** `GET /suppliers` : fournisseurs avec leur reste dû (`balance`). */
  suppliers: (shopId: string) => Promise<SupplierAccount[]>;
  now: () => Date;
}

export function createDashboardDeps(services: AppServices): DashboardDeps {
  const { api, session } = services;
  const shop = (shopId: string) => ({ shop_id: shopId });
  return {
    reporting: createHttpReporting(services),
    expenses: createHttpExpenses(services),
    sales: createHttpSales(services),
    stock: createHttpStock(services),
    sellers: (shopId, period) =>
      session.authorized((token) =>
        api.get(SELLERS, { token, params: shop(shopId), query: periodParams(period) }),
      ),
    topFabrics: (shopId, period) =>
      session.authorized((token) =>
        api.get(TOP_FABRICS, {
          token,
          params: shop(shopId),
          query: { ...periodParams(period), limit: TOP_FABRICS_LIMIT },
        }),
      ),
    flaggedSales: (shopId, from, to, cursor) =>
      session.authorized((token) =>
        api.get(SALES, {
          token,
          params: shop(shopId),
          query: { from, to, flagged: true, cursor },
        }),
      ),
    suppliers: async (shopId) => {
      const found = await session.authorized((token) =>
        api.get(SUPPLIERS, { token, params: shop(shopId) }),
      );
      return found.items;
    },
    now: () => new Date(),
  };
}

export const DashboardContext = createContext<DashboardDeps | null>(null);

/** Hors d'un fournisseur, c'est une erreur de câblage (fail-fast). */
export function useDashboardDeps(): DashboardDeps {
  const deps = useContext(DashboardContext);
  if (deps === null) {
    throw new Error("useDashboardDeps doit être appelé sous DashboardContext");
  }
  return deps;
}
