/**
 * Quantités et prix selon l'unité de stock servie, pour tous les écrans v2 : « 118 m » au
 * mètre (Textile), « 60 pièces » à la pièce (Prêt-à-porter), « 3 motos » à l'unité (Motos,
 * seul profil stocké en `UNIT`) ; prix « 1 500 FCFA/m », « 1 500 FCFA/pièce », « …/moto ». Une unité inconnue, ou un nombre de pièces non entier, est une rupture
 * de contrat : erreur explicite plutôt qu'un texte faux.
 */
import { quantityText } from "../../features/stock/quantities";
import { formatMoney, formatQuantity } from "../../shared/format";

/** Mot d'une unité comptée. */
export interface CountNoun {
  one: string;
  many: string;
}

export const PIECE_NOUN: CountNoun = { one: "pièce", many: "pièces" };
export const MOTO_NOUN: CountNoun = { one: "moto", many: "motos" };

/** Unités comptées et leur mot ; le mètre est à part. */
const COUNTED: Readonly<Record<string, CountNoun>> = { PIECE: PIECE_NOUN, UNIT: MOTO_NOUN };

/** Mot de l'unité comptée, `null` pour le mètre ; une unité inconnue est une erreur. */
function countedNoun(unit: string): CountNoun | null {
  const code = unit.toUpperCase();
  if (code === "METER") return null;
  const noun = COUNTED[code];
  if (noun === undefined) throw new Error(`Unité de stock inconnue : « ${unit} »`);
  return noun;
}

/** « 3 motos », « 1 moto », « 0 moto » ; `value` servi (« 3.000 »), entier exigé. */
export function countAmount(value: string, noun: CountNoun): string {
  const count = Number(value);
  if (!Number.isInteger(count)) throw new Error(`Nombre de ${noun.many} non entier : « ${value} »`);
  return formatQuantity(value, Math.abs(count) > 1 ? noun.many : noun.one);
}

/** « 60 pièces », « 1 pièce », « −2 pièces » (vendu sans stock) ; `value` servi (« 60.000 »). */
export function piecesAmount(value: string): string {
  return countAmount(value, PIECE_NOUN);
}

/** Quantité d'une unité de stock : « 118 m », « 60 pièces » ou « 3 motos ». */
export function amountText(value: string, unit: string): string {
  const noun = countedNoun(unit);
  return noun === null ? quantityText(value, unit) : countAmount(value, noun);
}

/** Suffixe court du prix d'une unité : « /m », « /pièce », « /moto ». */
export function perUnitSuffix(unit: string): string {
  const noun = countedNoun(unit);
  return noun === null ? "/m" : `/${noun.one}`;
}

/** Montant d'une unité de stock : « 1 500 FCFA/m », « 1 500 FCFA/pièce ». */
export function moneyPer(amount: number, unit: string): string {
  return `${formatMoney(amount)}${perUnitSuffix(unit)}`;
}
