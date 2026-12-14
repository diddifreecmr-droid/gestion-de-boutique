/** Lignes de la liste Arrivages et fournisseurs (P1) : calculs purs, testés à part. */
import type { Purchase } from "../../core/gateways/purchasingContract";
import { formatQuantity } from "../../shared/format";
import { formatDate } from "../../shared/format";
import { piecesAmount } from "../profile/amounts";
import { nounCount, type Noun } from "../profile/v2Profile";
import type { SupplierAccount } from "./moreDeps";
import { NO_NUMBER, unpaidText } from "./supplierText";

export interface SuppliersData {
  suppliers: SupplierAccount[];
  /** Arrivages des 12 derniers mois, du plus récent au plus ancien (ordre du serveur). */
  purchases: Purchase[];
}

/** Total à payer aux fournisseurs : la somme des restes dus. */
export function totalDue(suppliers: readonly SupplierAccount[]): number {
  return suppliers.reduce((sum, supplier) => sum + supplier.balance, 0);
}

/** Les fournisseurs qui ont un reste dû, du plus gros au plus petit. */
export function suppliersDue(suppliers: readonly SupplierAccount[]): SupplierAccount[] {
  return suppliers.filter((s) => s.balance > 0).sort((a, b) => b.balance - a.balance);
}

/** « 1 arrivage non soldé » : arrivages valides du fournisseur avec un reste, dans la fenêtre lue. */
export function unpaidSubtitle(supplierId: string, purchases: readonly Purchase[]): string {
  const unpaid = purchases.filter(
    (p) => p.supplier_id === supplierId && p.status === "valid" && p.balance > 0,
  );
  return unpaidText(unpaid.length);
}

/** « BL-2026-09 · 12/12/2026 » ; sans numéro de bon : « Sans n° · 20/11/2026 ». */
export function arrivalTitle(purchase: Pick<Purchase, "invoice_ref" | "purchase_date">): string {
  const ref = purchase.invoice_ref?.trim() ?? "";
  return `${ref === "" ? NO_NUMBER : ref} · ${formatDate(purchase.purchase_date)}`;
}

/** Quantité totale des lignes d'une unité (« METER », « PIECE ») ; `null` s'il n'y en a aucune. */
function totalOf(purchase: Purchase, unit: string): number | null {
  const lines = purchase.lines.filter((line) => line.stock_unit.toUpperCase() === unit);
  if (lines.length === 0) return null;
  return lines.reduce((sum, line) => sum + Number(line.stock_quantity), 0);
}

/**
 * « Éts Mbarga · 3 tissus · 195 m » (Prêt-à-porter : « · 3 articles · 195 pièces ») ;
 * fournisseur inconnu : « Sans fournisseur ».
 */
export function arrivalSubtitle(
  purchase: Purchase,
  suppliers: readonly Pick<SupplierAccount, "id" | "name">[],
  item: Noun,
): string {
  const supplier = suppliers.find((s) => s.id === purchase.supplier_id);
  const parts = [supplier?.name ?? "Sans fournisseur", nounCount(purchase.article_count, item)];
  const meters = totalOf(purchase, "METER");
  if (meters !== null) parts.push(formatQuantity(meters, "m"));
  const pieces = totalOf(purchase, "PIECE");
  if (pieces !== null) parts.push(piecesAmount(String(pieces)));
  return parts.join(" · ");
}
