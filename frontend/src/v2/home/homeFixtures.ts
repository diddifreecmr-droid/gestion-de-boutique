/** Faux serveur et données de l'accueil v2 (tests seulement) : boutique Textile « Mode Maroua ». */
import type { SaleResult } from "../../core/gateways/salesContract";
import type { StockRow } from "../../core/gateways/stockContract";
import { apparelShop, type ShopRole } from "../../testing/apparelShop";
import { SHOP_A, type Reply } from "../../testing/fakeApi";
import { renderApp } from "../../testing/renderApp";
import { saleCommand } from "../../testing/salesFixtures";
import { COLUMNS, matrixUrl, stockRow } from "../../testing/stock";
import { BAZIN, BOUTIQUE, WX } from "../../testing/textileSale";
import { saleResult } from "../../testing/textileSaleResult";

export const V2_HOME = `/v2/s/${SHOP_A}`;
export const API = `/api/v1/shops/${SHOP_A}`;
export const SALES = `GET ${API}/sales`;
/** Matrice de stock de l'accueil (toute la boutique, tri par nom). */
export const STOCK = matrixUrl();
/** Prix de 3 m de Wax à 2 500 le mètre. */
export const WAX_3M = 7_500;

const BY_ID = new Map([
  [WX.id, WX],
  [BAZIN.id, BAZIN],
]);

/** Vente Textile du jour : 3 m de Wax en espèces (7 500 FCFA), numéro `V-000{rank}`. */
export function textileSale(rank: number, overrides: Partial<SaleResult> = {}): SaleResult {
  const body = saleCommand({
    id: `sale-${String(rank)}`,
    location_id: BOUTIQUE.id,
    lines: [
      { article_id: WX.id, sale_mode: "meter", quantity: "3", unit_price: 2_500, details: [] },
    ],
    payments: [{ mode_id: "pm-cash", amount: WAX_3M, reference: null }],
  });
  return { ...saleResult(body, BY_ID, rank), ...overrides };
}

/** Ligne de la matrice de stock du gérant : tissu au mètre, statut servi. */
export function watchRow(name: string, status: StockRow["stock_status"], total: string): StockRow {
  return stockRow("owner", {
    article_id: `art-${name}`,
    display_name: name,
    stock_unit: "METER",
    stock_status: status,
    total,
  });
}

export function matrix(items: StockRow[]) {
  return { locations: COLUMNS, items };
}

/** Accueil v2 d'une boutique Textile ; `extra` remplace des routes précises du faux serveur. */
export function openV2Home(role: ShopRole, extra: Record<string, Reply | Reply[]> = {}) {
  const routes = apparelShop("textile", role);
  Object.assign(routes, extra);
  return renderApp(V2_HOME, routes);
}
