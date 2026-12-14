/** Faux serveur et données de l'écran Ventes v2 (tests seulement) : boutique Textile « Mode Maroua ». */
import type { SaleResult } from "../../core/gateways/salesContract";
import { apparelShop, type ShopRole } from "../../testing/apparelShop";
import { SHOP_A, type Reply } from "../../testing/fakeApi";
import { renderApp } from "../../testing/renderApp";
import { NOW, TODAY } from "../../testing/salesFixtures";
import { API } from "../home/homeFixtures";

export { textileSale, WAX_3M } from "../home/homeFixtures";
export { NOW, TODAY };

export const V2_SALES = `/v2/s/${SHOP_A}/ventes`;
/** Ventes du jour (`from` = `to` = aujourd'hui) ; la veille : `daySales("2026-11-10")`. */
export const daySales = (day: string) => `GET ${API}/sales?from=${day}&to=${day}`;
export const DAY_SALES = daySales(TODAY);
export const FLAGGED_SALES = `${DAY_SALES}&flagged=true`;
export const saleUrl = (id: string) => `GET ${API}/sales/${id}`;
export const flagUrl = (id: string) => `POST ${API}/sales/${id}/cancel-flag`;

/** La vente signalée annulée par `by` (motif facultatif) : statut inchangé, `cancel_flag` posé. */
export function flagged(sale: SaleResult, by: string, reason: string | null): SaleResult {
  return { ...sale, cancel_flag: { flagged_by: by, flagged_at: NOW, reason } };
}

/** Écran Ventes v2 (ou la fiche `?id=`) ; `extra` remplace des routes précises du faux serveur. */
export function openV2Sales(
  role: ShopRole,
  extra: Record<string, Reply | Reply[]> = {},
  search = "",
) {
  const routes = apparelShop("textile", role);
  Object.assign(routes, extra);
  return renderApp(`${V2_SALES}${search}`, routes);
}
