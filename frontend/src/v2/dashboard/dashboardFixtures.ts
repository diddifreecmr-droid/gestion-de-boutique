/**
 * Faux serveur du Tableau de bord v2 (tests seulement) : boutique Textile « Mode Maroua », jour
 * de référence mercredi 11/11/2026. Les routes du tableau sont servies par chemin et lisent leur
 * requête (`period`, `from`, `to`, `flagged`), si bien qu'un changement de période se voit.
 */
import type { Dashboard } from "../../core/gateways/reportingContract";
import type { ExpensePage } from "../../core/gateways/expensesContract";
import { apparelShop, type ShopRole } from "../../testing/apparelShop";
import { compared, dashboardBody, period, TODAY } from "../../testing/dashboard";
import { expense, page as expensePage } from "../../testing/expensesApi";
import { json, SHOP_A, type Reply } from "../../testing/fakeApi";
import { marginsBody } from "../../testing/margins";
import { renderApp } from "../../testing/renderApp";
import { page } from "../../testing/salesFixtures";
import { OWNER_ID, SELLER_ID } from "../../testing/salesServer";
import { matrix, textileSale, watchRow } from "../home/homeFixtures";
import { MBARGA, MBASSI, SETTLED_SUPPLIER } from "../more/moreFixtures";
import type { SellersReport, TopFabrics } from "./dashboardDeps";

export const V2_HOME = `/v2/s/${SHOP_A}`;
export const V2_DASHBOARD = `${V2_HOME}/tableau-de-bord`;
export const API = `/api/v1/shops/${SHOP_A}`;
export const WEEK_FROM = "2026-11-05";
/** Lecture des barres : les 7 derniers jours, quelle que soit la période. */
export const WEEK_URL = `GET ${API}/dashboard?period=custom&from=${WEEK_FROM}&to=${TODAY}`;
export const TODAY_URL = `GET ${API}/dashboard?period=today`;
export const YESTERDAY_URL = `GET ${API}/dashboard?period=yesterday`;
export const EXPENSES_POST = `POST ${API}/expenses`;

export type Handler = (query: URLSearchParams) => Response;
export type Handlers = Record<string, Handler>;

/** Hier : 500 000 vendus, aucune comparaison possible pour l'encaissé. */
export function yesterdayBody(): Dashboard {
  return dashboardBody({
    period: period("yesterday", "2026-11-10", "2026-11-10", 1),
    previous_period: period("yesterday", "2026-11-09", "2026-11-09", 1),
    summary: {
      ...dashboardBody().summary,
      sales: compared(500_000, 400_000, "25.00"),
    },
  });
}

/** 7 jours du 05/11 au 11/11 : la série des barres. */
export function weekDashboard(): Dashboard {
  const days = ["05", "06", "07", "08", "09", "10", "11"].map((day) => `2026-11-${day}`);
  const sales = [100_000, 0, 250_000, 80_000, 1_000_000, 0, 2_340_000];
  return dashboardBody({
    period: period("custom", WEEK_FROM, TODAY, 7),
    series: {
      points: days.map((day, index) => ({ day, sales: sales[index] ?? 0, margin: 0 })),
      total_sales: 3_770_000,
      total_margin: 0,
      average_sales: 538_571,
      average_margin: 0,
    },
  });
}

/** Tableau servi selon la requête : aujourd'hui, hier, 7 jours (avec série) ou dates libres. */
export function dashboardFor(query: URLSearchParams): Dashboard {
  const kind = query.get("period");
  if (kind === "today") return dashboardBody();
  if (kind === "yesterday") return yesterdayBody();
  if (kind === "custom") {
    const from = query.get("from") ?? "";
    const to = query.get("to") ?? "";
    if (from === WEEK_FROM && to === TODAY) return weekDashboard();
    return dashboardBody({ period: period("custom", from, to, 3) });
  }
  throw new Error(`Faux serveur : période inattendue « ${String(kind)} »`);
}

export const SELLERS: SellersReport = {
  period: period("today", TODAY, TODAY, 1),
  sellers: [
    { user_id: SELLER_ID, name: "Issa", sales_count: 2, sold: 1_840_000, collected: 900_000 },
    {
      user_id: OWNER_ID,
      name: "Aïssatou Bello",
      sales_count: 1,
      sold: 500_000,
      collected: 200_000,
    },
  ],
  totals: { sales_count: 3, sold: 2_340_000, collected: 1_100_000 },
};

export const TOP_FABRICS: TopFabrics = {
  period: period("today", TODAY, TODAY, 1),
  limit: 5,
  items: [
    {
      fabric: "Bazin riche",
      article_id: null,
      name: "Bazin riche",
      colors: 2,
      stock_unit: "METER",
      quantity: "12",
      sold: 960_000,
    },
  ],
};

/** Une vente signalée annulée par Issa (B3), et la liste ordinaire des ventes du jour. */
export const FLAGGED = textileSale(150, {
  seller_id: SELLER_ID,
  cancel_flag: {
    flagged_by: SELLER_ID,
    flagged_at: "2026-11-11T09:30:00Z",
    reason: "Erreur de tissu",
  },
});

/** Dépenses de la période servie (bornes de la requête) ; `amounts` : dépenses valables. */
export function expensesFor(amounts: number[]): (query: URLSearchParams) => ExpensePage {
  return (query) =>
    expensePage(
      amounts.map((amount, index) =>
        expense({
          id: `exp-${String(index)}`,
          amount,
          description: index === 0 ? "Électricité (ENEO)" : null,
        }),
      ),
      { first_day: query.get("from") ?? "", last_day: query.get("to") ?? "" },
    );
}

export function defaultHandlers(): Handlers {
  return {
    "GET /dashboard": (query) => json(200, dashboardFor(query)),
    "GET /dashboard/sellers": () => json(200, SELLERS),
    "GET /dashboard/top-fabrics": () => json(200, TOP_FABRICS),
    "GET /dashboard/margins": () => json(200, marginsBody()),
    "GET /expenses": (query) => json(200, expensesFor([45_000])(query)),
    "GET /suppliers": () =>
      json(200, { items: [MBARGA, MBASSI, SETTLED_SUPPLIER], next_cursor: null }),
    "GET /stock": () =>
      json(
        200,
        matrix([
          watchRow("Wax uni", "ok", "40.000"),
          watchRow("Superfine — Gris", "low", "1.500"),
          watchRow("Toyobo — Blanc", "out", "0.000"),
        ]),
      ),
    "GET /sales": (query) =>
      json(
        200,
        page(
          query.get("flagged") === "true"
            ? [FLAGGED]
            : [textileSale(141, { seller_id: OWNER_ID }), FLAGGED],
        ),
      ),
  };
}

/** Routes de la boutique : `handlers` par chemin (requête lue), `extra` par adresse exacte. */
export function dashboardRoutes(
  role: ShopRole,
  handlers: Partial<Handlers> = {},
  extra: Record<string, Reply | Reply[]> = {},
): Record<string, Reply | Reply[]> {
  const base = apparelShop("textile", role);
  const served: Handlers = { ...defaultHandlers(), ...(handlers as Handlers) };
  return new Proxy(extra, {
    get(target, key) {
      if (typeof key !== "string") return undefined;
      if (key in target) return Reflect.get(target, key) as unknown;
      const at = key.indexOf(` ${API}`);
      if (at >= 0) {
        const url = new URL(key.slice(at + 1), "http://test");
        const handler = served[`${key.slice(0, at)} ${url.pathname.slice(API.length)}`];
        if (handler !== undefined) {
          const answer: Reply = () => handler(url.searchParams);
          return answer;
        }
      }
      return Reflect.get(base, key) as unknown;
    },
  });
}

export function openV2Dashboard(
  role: ShopRole = "owner",
  handlers: Partial<Handlers> = {},
  extra: Record<string, Reply | Reply[]> = {},
  path = V2_DASHBOARD,
) {
  return renderApp(path, dashboardRoutes(role, handlers, extra));
}
