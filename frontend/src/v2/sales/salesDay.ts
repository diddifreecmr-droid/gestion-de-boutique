/**
 * Ventes d'un jour (docs/parcours/ventes.md) : liste simple, Vendu / Encaissé calculés par le
 * serveur (le vendeur ne reçoit que ses ventes ; le gérant toute la boutique). Une vente
 * **signalée** annulée (T6) ou annulée par le gérant compte comme annulée : hors des chiffres,
 * mais toujours dans la liste, marquée « Annulée ».
 */
import type { SalePage, SaleResult, SalesGateway } from "../../core/gateways/salesContract";
import { count } from "../../features/dashboard/homeText";
import { addDays } from "../../features/expenses/businessDay";
import { modeText } from "../home/homeSales";
import { linesSummary } from "../home/homeText";
import type { V2SalesApi } from "./salesApi";
import { sellerText, type SaleRefsV2 } from "./salesRefs";
import { vehicleSummary } from "./soldDetails";

export interface DayQuery {
  /** Jour métier « AAAA-MM-JJ ». */
  day: string;
  /** Gérant : seulement les ventes signalées annulées (`flagged=true`). */
  flaggedOnly: boolean;
}

export interface DaySale {
  id: string;
  number: string;
  soldAt: string;
  summary: string;
  mode: string;
  /** Nom du vendeur (gérant seulement). */
  seller: string | null;
  total: number;
  credit: boolean;
  cancelled: boolean;
}

/** Annulée par le gérant (v1) ou signalée annulée par le vendeur (T6). */
export function isCancelled(sale: SaleResult): boolean {
  return sale.status === "cancelled" || sale.cancel_flag !== null;
}

/** `vehicle` (Motos) : chaque moto avec sa couleur et son châssis, au lieu des quantités. */
export function toDaySale(sale: SaleResult, refs: SaleRefsV2, vehicle = false): DaySale {
  return {
    id: sale.id,
    number: sale.number,
    soldAt: sale.sold_at,
    summary: vehicle ? vehicleSummary(sale.lines) : linesSummary(sale.lines),
    mode: modeText(sale, refs.modes),
    seller: refs.role === "owner" ? sellerText(refs, sale.seller_id) : null,
    total: sale.total,
    credit: sale.kind === "credit",
    cancelled: isCancelled(sale),
  };
}

/** Une page du jour : liste v1 par défaut, route v2 pour les ventes signalées. */
export function loadDayPage(
  deps: { sales: SalesGateway; v2: V2SalesApi },
  shopId: string,
  query: DayQuery,
): Promise<SalePage> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(query.day)) {
    throw new Error(`loadDayPage : jour invalide « ${query.day} »`);
  }
  if (query.flaggedOnly) return deps.v2.listFlagged(shopId, query.day);
  return deps.sales.listSales(shopId, { from: query.day, to: query.day }, null);
}

export const previousDay = (day: string) => addDays(day, -1);
export const nextDay = (day: string) => addDays(day, 1);

/** « Vendu le 10/12 » (Figma « Vendu ») ; aujourd'hui : « Vendu aujourd'hui ». */
export function soldLabel(day: string, today: string): string {
  if (day === today) return "Vendu aujourd'hui";
  const [, month = "", dayOfMonth = ""] = /^\d{4}-(\d{2})-(\d{2})$/.exec(day) ?? [];
  if (month === "" || dayOfMonth === "") throw new Error(`soldLabel : jour invalide « ${day} »`);
  return `Vendu le ${dayOfMonth}/${month}`;
}

/** « 4 ventes », « Aucune vente ». */
export const salesCount = (value: number) => count(value, "vente", "ventes", "Aucune vente");
