/**
 * Textes de l'écran Stock v2 (docs/parcours/stock.md, pret-a-porter.md) : quantités (mètres et
 * rouleaux, ou pièces), montants de l'unité, comptes.
 */
import type { PieceWords } from "../../core/profile/pieceWords";
import { rollsText } from "../../features/stock/quantities";
import type { StockLine } from "../../features/stock/stockView";
import { amountText, moneyPer } from "../profile/amounts";

/** Prix absent : le vendeur tape le prix à chaque vente. */
export const NOT_SET = "non fixé";
/** Coût absent : aucun arrivage encore, le serveur ne peut pas le calculer. */
export const NOT_COMPUTABLE = "non calculable";
export const OUT_OF_STOCK = "Rupture";
export const LOW_STOCK = "Stock bas";

/** « 6 rouleaux + 20 m » quand la longueur du rouleau est connue, sinon « 118 m », « 60 pièces ». */
export function stockQuantity(line: StockLine, words: PieceWords): string {
  return line.rolls === null
    ? amountText(line.total, line.unit)
    : rollsText(line.rolls, line.unit, words);
}

/** Montant de l'unité : « 1 500 FCFA/m », « 1 500 FCFA/pièce » ; absent : `missing`. */
export function moneyOr(amount: number | null, unit: string, missing: string): string {
  return amount === null ? missing : moneyPer(amount, unit);
}
