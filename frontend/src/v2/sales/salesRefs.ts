/**
 * Référentiels de l'écran Ventes v2 : noms des modes de paiement (`saleSetup`) et, pour le
 * gérant, noms des vendeurs (`GET /members`, refusé au vendeur, qui ne voit que ses ventes).
 */
import type { CatalogGateway } from "../../core/gateways/catalogContract";
import type { SaleMember, SaleResult, SalesGateway } from "../../core/gateways/salesContract";
import { formatDate, formatTime } from "../../shared/format";
import { UNKNOWN_SELLER, type HomeRole } from "../home/homeSales";

export interface SaleRefsV2 {
  role: HomeRole;
  userId: string;
  modes: ReadonlyMap<string, string>;
  /** Vide pour le vendeur. */
  names: ReadonlyMap<string, string>;
}

export async function loadSaleRefsV2(
  gateways: { sales: SalesGateway; catalog: CatalogGateway },
  shopId: string,
  who: { role: HomeRole; userId: string },
): Promise<SaleRefsV2> {
  const [setup, members] = await Promise.all([
    gateways.catalog.saleSetup(shopId),
    who.role === "owner" ? gateways.sales.members(shopId) : Promise.resolve<SaleMember[]>([]),
  ]);
  return {
    ...who,
    modes: new Map(setup.payment_modes.map((mode) => [mode.id, mode.name])),
    names: new Map(members.map((member) => [member.user_id, member.name])),
  };
}

/** « vous » pour soi-même, sinon le nom du membre (gérant) ou « Vendeur inconnu ». */
export function sellerText(refs: SaleRefsV2, userId: string): string {
  if (userId === refs.userId) return "vous";
  return refs.names.get(userId) ?? UNKNOWN_SELLER;
}

/** Qui peut signaler : le gérant sur toute vente valide, le vendeur sur les siennes seulement. */
export function canFlag(sale: SaleResult, refs: SaleRefsV2): boolean {
  if (sale.status !== "valid" || sale.cancel_flag !== null) return false;
  return refs.role === "owner" || sale.seller_id === refs.userId;
}

/**
 * « Signalée annulée le 11/11/2026 à 10 h 00 par Issa — motif : erreur de saisie » ; sans
 * motif, la phrase s'arrête au nom. `null` si la vente n'est pas signalée.
 */
export function flagText(sale: SaleResult, refs: SaleRefsV2): string | null {
  const flag = sale.cancel_flag;
  if (flag === null) return null;
  const at = `${formatDate(flag.flagged_at)} à ${formatTime(flag.flagged_at)}`;
  const base = `Signalée annulée le ${at} par ${sellerText(refs, flag.flagged_by)}`;
  return flag.reason === null || flag.reason === "" ? base : `${base} — motif : ${flag.reason}`;
}

/** Mention de l'annulation complète faite par le gérant (v1) : « Annulée le … — motif : … ». */
export function cancellationText(sale: SaleResult, refs: SaleRefsV2): string | null {
  const cancel = sale.cancellation;
  if (cancel === null) return null;
  const at = `${formatDate(cancel.cancelled_at)} à ${formatTime(cancel.cancelled_at)}`;
  return `Annulée le ${at} par ${sellerText(refs, cancel.cancelled_by)} — motif : ${cancel.reason}`;
}
