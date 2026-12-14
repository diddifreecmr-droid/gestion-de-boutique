/**
 * Faux serveur et données de l'écran Stock v2 (tests seulement) : boutique Textile « Mode
 * Maroua », tissus en rouleaux de 30 m. Le vendeur reçoit la matrice **sans coût** (le faux
 * serveur Textile la lui refuse par défaut : la route est remplacée ici).
 */
import type { ArticleResponse } from "../../core/gateways/catalogAdminContract";
import type { StockRow } from "../../core/gateways/stockContract";
import { apparelShop, type ShopRole } from "../../testing/apparelShop";
import { ownerArticle } from "../../testing/catalog";
import { json, SHOP_A, type Reply } from "../../testing/fakeApi";
import { renderApp } from "../../testing/renderApp";
import { COLUMNS, matrixUrl, stockRow } from "../../testing/stock";

export const V2_STOCK = `/v2/s/${SHOP_A}/stock`;
export const API = `/api/v1/shops/${SHOP_A}`;
/** Matrice de stock (toute la boutique, tri par nom). */
export const STOCK = matrixUrl();
export const FABRICS = `POST ${API}/articles/fabrics`;
export const colorsUrl = (fabric: string) => `POST ${API}/articles/fabrics/${fabric}/colors`;

export interface TextileRow {
  name: string;
  status: StockRow["stock_status"];
  total: string;
  /** Rouleaux entiers et reste ; absent : tissu compté au mètre seulement. */
  rolls?: { count: number; rest: string };
  basePrice?: number | null;
  wac?: number | null;
}

/** Ligne de matrice d'un tissu, vue par le rôle (aucune clé de coût pour le vendeur). */
export function textileRow(role: ShopRole, row: TextileRow): StockRow {
  return stockRow(role, {
    article_id: `art-${row.name}`,
    display_name: row.name,
    stock_unit: "METER",
    stock_status: row.status,
    total: row.total,
    ...(row.rolls === undefined ? {} : { rolls: row.rolls.count, meters_rest: row.rolls.rest }),
    base_price: row.basePrice === undefined ? 1_500 : row.basePrice,
    ...(role === "owner"
      ? { last_cost: 1_050, wac: row.wac === undefined ? 1_050 : row.wac, wac_value: 100_000 }
      : {}),
  });
}

/** Rouleaux de 30 m ; tri par nom comme le serveur. « Bazin riche » est hors nomenclature. */
export const ROWS: readonly TextileRow[] = [
  { name: "Bazin riche", status: "ok", total: "12.000", basePrice: 4_000 },
  { name: "Djampar — Jaune", status: "ok", total: "150.000", rolls: { count: 5, rest: "0.000" } },
  { name: "Djampar — Rouge", status: "ok", total: "200.000", rolls: { count: 6, rest: "20.000" } },
  {
    name: "Popline lourd — Bleu ciel",
    status: "out",
    total: "0.000",
    rolls: { count: 0, rest: "0.000" },
  },
  {
    name: "Popline lourd — Kaki",
    status: "low",
    total: "50.000",
    rolls: { count: 1, rest: "20.000" },
  },
];

export function matrix(role: ShopRole, rows: readonly TextileRow[] = ROWS) {
  return { locations: COLUMNS, items: rows.map((row) => textileRow(role, row)) };
}

/** Une couleur d'un tissu telle que le serveur la crée (« Tergal — Gris »), stock à 0. */
export function fabricColor(fabric: string, color: string): ArticleResponse {
  return ownerArticle({
    id: `art-${fabric}-${color}`,
    display_name: `${fabric} — ${color}`,
    brand: null,
    model: null,
    fabric,
    stock_unit: "METER",
    sold_by_piece: true,
    piece_length_m: "30.0",
    attributes: { color },
    base_price: 1_500,
    base_price_piece: 45_000,
    min_price: null,
    last_cost: null,
    wac: null,
  });
}

/**
 * Écran Stock v2 (ou un de ses enfants, `path`) d'une boutique Textile ; la matrice du rôle
 * est servie sauf si `extra` remplace la route.
 */
export function openV2Stock(
  role: ShopRole,
  extra: Record<string, Reply | Reply[]> = {},
  path = V2_STOCK,
) {
  const routes = apparelShop("textile", role);
  Object.assign(routes, { [STOCK]: json(200, matrix(role)) }, extra);
  return renderApp(path, routes);
}
