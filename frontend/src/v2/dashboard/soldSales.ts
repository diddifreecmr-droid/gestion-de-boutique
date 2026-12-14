/**
 * Détail de « Vendu » (T2) et ventes annulées (T4) : les ventes de la période, toutes pages
 * lues, avec le nom du vendeur (`GET /members`, gérant seul). Aucun coût ni marge n'en sort.
 */
import type { SalePage, SaleResult, SalesGateway } from "../../core/gateways/salesContract";
import { linesSummary } from "../home/homeText";
import { UNKNOWN_SELLER } from "./dashboardText";

/** Pages lues au plus pour une période : au-delà, la liste est trop longue pour l'écran. */
export const MAX_PAGES = 20;

export interface SoldSale {
  id: string;
  number: string;
  soldAt: string;
  soldOn: string;
  /** « Wax Fleur de mariage 3 m, Bazin riche 2 m ». */
  summary: string;
  seller: string;
  total: number;
  cancelled: boolean;
  /** Signalement d'annulation du vendeur (B3), s'il existe. */
  flag: { by: string; at: string; reason: string | null } | null;
}

export type PageReader = (cursor: string | null) => Promise<SalePage>;

/** Toutes les pages d'une liste de ventes, dans l'ordre servi (plus récentes en tête). */
export async function readAllSales(read: PageReader): Promise<SaleResult[]> {
  const items: SaleResult[] = [];
  let cursor: string | null = null;
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const found: SalePage = await read(cursor);
    items.push(...found.items);
    cursor = found.next_cursor;
    if (cursor === null) return items;
  }
  throw new Error(`Liste de ventes trop longue : plus de ${String(MAX_PAGES)} pages`);
}

export function soldSale(sale: SaleResult, names: ReadonlyMap<string, string>): SoldSale {
  const name = (id: string) => names.get(id) ?? UNKNOWN_SELLER;
  return {
    id: sale.id,
    number: sale.number,
    soldAt: sale.sold_at,
    soldOn: sale.sold_on,
    summary: linesSummary(sale.lines),
    seller: name(sale.seller_id),
    total: sale.total,
    cancelled: sale.status === "cancelled",
    flag:
      sale.cancel_flag === null
        ? null
        : {
            by: name(sale.cancel_flag.flagged_by),
            at: sale.cancel_flag.flagged_at,
            reason: sale.cancel_flag.reason,
          },
  };
}

/** Ventes de la période (toutes pages) et noms des vendeurs, en une lecture. */
export async function loadSoldSales(
  sales: SalesGateway,
  shopId: string,
  read: PageReader,
): Promise<SoldSale[]> {
  const [items, members] = await Promise.all([readAllSales(read), sales.members(shopId)]);
  const names = new Map(members.map((member) => [member.user_id, member.name]));
  return items.map((sale) => soldSale(sale, names));
}
