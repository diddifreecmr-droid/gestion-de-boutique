/**
 * Quantités et prix selon l'unité de stock servie, pour tous les écrans v2 : « 118 m » au
 * mètre (Textile), « 60 pièces » à la pièce (Prêt-à-porter) ; prix « 1 500 FCFA/m » ou
 * « 1 500 FCFA/pièce ». Une unité inconnue, ou un nombre de pièces non entier, est une rupture
 * de contrat : erreur explicite plutôt qu'un texte faux.
 */
import { quantityText } from "../../features/stock/quantities";
import { formatMoney, formatQuantity } from "../../shared/format";

const COUNTED = new Set(["PIECE", "UNIT"]);

function isMeter(unit: string): boolean {
  if (unit.toUpperCase() === "METER") return true;
  if (COUNTED.has(unit.toUpperCase())) return false;
  throw new Error(`Unité de stock inconnue : « ${unit} »`);
}

/** « 60 pièces », « 1 pièce », « −2 pièces » (vendu sans stock) ; `value` servi (« 60.000 »). */
export function piecesAmount(value: string): string {
  const count = Number(value);
  if (!Number.isInteger(count)) throw new Error(`Nombre de pièces non entier : « ${value} »`);
  return formatQuantity(value, Math.abs(count) > 1 ? "pièces" : "pièce");
}

/** Quantité d'une unité de stock : « 118 m » ou « 60 pièces ». */
export function amountText(value: string, unit: string): string {
  return isMeter(unit) ? quantityText(value, unit) : piecesAmount(value);
}

/** Suffixe court du prix d'une unité : « /m », « /pièce ». */
export function perUnitSuffix(unit: string): string {
  return isMeter(unit) ? "/m" : "/pièce";
}

/** Montant d'une unité de stock : « 1 500 FCFA/m », « 1 500 FCFA/pièce ». */
export function moneyPer(amount: number, unit: string): string {
  return `${formatMoney(amount)}${perUnitSuffix(unit)}`;
}
