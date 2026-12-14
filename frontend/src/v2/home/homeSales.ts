/**
 * Ventes du jour de l'accueil v2 : total et nombre calculés par le serveur (`GET /sales` du
 * jour ; le vendeur ne reçoit que **ses** ventes, RG-D02), les 5 dernières avec articles,
 * mode de paiement et, pour le gérant, le nom du vendeur. Aucun coût ni marge n'en sort.
 */
import type { CatalogGateway } from "../../core/gateways/catalogContract";
import type { SaleMember, SaleResult, SalesGateway } from "../../core/gateways/salesContract";
import { RECENT_LIMIT } from "../../features/dashboard/todaySales";
import { linesSummary } from "./homeText";

export type HomeRole = "owner" | "seller";

export interface HomeSale {
  id: string;
  number: string;
  soldAt: string;
  /** Articles vendus : « Wax Fleur de mariage 3 m ». */
  summary: string;
  /** « Espèces », « Crédit », « Espèces + Orange Money ». */
  mode: string;
  /** Nom du vendeur (gérant seulement) ; `null` pour le vendeur, qui ne voit que les siennes. */
  seller: string | null;
  total: number;
  cancelled: boolean;
}

export interface HomeSales {
  total: number;
  count: number;
  paid: number;
  recent: HomeSale[];
}

export interface HomeSalesGateways {
  sales: SalesGateway;
  catalog: CatalogGateway;
}

export const CREDIT_MODE = "Crédit";
export const UNKNOWN_MODE = "Mode inconnu";
export const NO_PAYMENT = "Sans paiement";
export const UNKNOWN_SELLER = "Vendeur inconnu";

/** « Espèces », « Crédit », « Espèces + Orange Money » : le vrai nom de chaque mode (décision 2). */
export function modeText(sale: SaleResult, modes: ReadonlyMap<string, string>): string {
  if (sale.kind === "credit") return CREDIT_MODE;
  if (sale.payments.length === 0) return NO_PAYMENT;
  const names = sale.payments.map((payment) => modes.get(payment.mode_id) ?? UNKNOWN_MODE);
  return [...new Set(names)].join(" + ");
}

/** Une seule page du jour (plus récentes en haut) ; modes et membres en une lecture. */
export async function loadHomeSales(
  gateways: HomeSalesGateways,
  shopId: string,
  role: HomeRole,
): Promise<HomeSales> {
  const [page, setup, members] = await Promise.all([
    gateways.sales.listSales(shopId, {}, null),
    gateways.catalog.saleSetup(shopId),
    role === "owner" ? gateways.sales.members(shopId) : Promise.resolve<SaleMember[]>([]),
  ]);
  const modes = new Map(setup.payment_modes.map((mode) => [mode.id, mode.name]));
  const names = new Map(members.map((member) => [member.user_id, member.name]));
  return {
    total: page.totals.total,
    count: page.totals.count,
    paid: page.totals.paid,
    recent: page.items.slice(0, RECENT_LIMIT).map((sale) => ({
      id: sale.id,
      number: sale.number,
      soldAt: sale.sold_at,
      summary: linesSummary(sale.lines),
      mode: modeText(sale, modes),
      seller: role === "owner" ? (names.get(sale.seller_id) ?? UNKNOWN_SELLER) : null,
      total: sale.total,
      cancelled: sale.status === "cancelled",
    })),
  };
}
