/**
 * Stock d'une boutique **Prêt-à-porter** pour les écrans v2 (tests seulement) : articles comptés
 * en pièces (`PIECE`), nommés « Article — Référence » (Figma « Écrans — Prêt-à-porter », Stock).
 * Le vendeur reçoit la matrice **sans coût**.
 */
import type { StockRow } from "../core/gateways/stockContract";
import { apparelShop, type ShopRole } from "./apparelShop";
import { json, SHOP_A, type Reply } from "./fakeApi";
import { renderApp } from "./renderApp";
import { COLUMNS, matrixUrl, stockRow } from "./stock";

export const APPAREL_STOCK_URL = matrixUrl();
export const APPAREL_V2_STOCK = `/v2/s/${SHOP_A}/stock`;

export interface ApparelRow {
  name: string;
  status: StockRow["stock_status"];
  total: string;
  basePrice?: number;
}

/** Ligne de matrice d'un article à la pièce, vue par le rôle (aucune clé de coût au vendeur). */
export function apparelRow(role: ShopRole, row: ApparelRow): StockRow {
  return stockRow(role, {
    article_id: `art-${row.name}`,
    display_name: row.name,
    stock_unit: "PIECE",
    stock_status: row.status,
    total: row.total,
    base_price: row.basePrice ?? 1_500,
    ...(role === "owner" ? { last_cost: 1_050, wac: 1_050, wac_value: 100_000 } : {}),
  });
}

/** Tri par nom comme le serveur. */
export const APPAREL_ROWS: readonly ApparelRow[] = [
  { name: "Jupe plissée — Jaune", status: "ok", total: "60.000" },
  { name: "Jupe plissée — Rouge", status: "ok", total: "92.000" },
  { name: "Jupe plissée — Vert", status: "ok", total: "36.000" },
  { name: "Pantalon chino — Bleu ciel", status: "out", total: "0.000" },
  { name: "Pantalon chino — Kaki", status: "low", total: "32.000" },
];

export function apparelMatrix(role: ShopRole, rows: readonly ApparelRow[] = APPAREL_ROWS) {
  return { locations: COLUMNS, items: rows.map((row) => apparelRow(role, row)) };
}

/** Écran Stock v2 (ou un de ses enfants, `path`) d'une boutique Prêt-à-porter. */
export function openApparelStock(
  role: ShopRole,
  extra: Record<string, Reply | Reply[]> = {},
  path = APPAREL_V2_STOCK,
) {
  const routes = apparelShop("apparel", role);
  Object.assign(routes, { [APPAREL_STOCK_URL]: json(200, apparelMatrix(role)) }, extra);
  return renderApp(path, routes);
}
