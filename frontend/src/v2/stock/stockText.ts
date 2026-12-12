/** Textes de l'écran Stock v2 (docs/parcours/stock.md) : quantités, montants au mètre, comptes. */
import type { PieceWords } from "../../core/profile/pieceWords";
import { count } from "../../features/dashboard/homeText";
import { quantityText, rollsText } from "../../features/stock/quantities";
import type { StockLine } from "../../features/stock/stockView";
import { formatMoney } from "../../shared/format";

/** Prix absent : le vendeur tape le prix à chaque vente. */
export const NOT_SET = "non fixé";
/** Coût absent : aucun arrivage encore, le serveur ne peut pas le calculer. */
export const NOT_COMPUTABLE = "non calculable";
export const OUT_OF_STOCK = "Rupture";
export const LOW_STOCK = "Stock bas";

/** « 6 rouleaux + 20 m » quand la longueur du rouleau est connue, sinon « 118 m ». */
export function stockQuantity(line: StockLine, words: PieceWords): string {
  return line.rolls === null
    ? quantityText(line.total, line.unit)
    : rollsText(line.rolls, line.unit, words);
}

/** Montant au mètre d'un tissu (« 1 500 FCFA/m ») ; une autre unité garde « 1 500 FCFA ». */
export function perUnit(amount: number, unit: string): string {
  return unit === "METER" ? `${formatMoney(amount)}/m` : formatMoney(amount);
}

export function moneyOr(amount: number | null, unit: string, missing: string): string {
  return amount === null ? missing : perUnit(amount, unit);
}

/** « 3 couleurs », « 1 couleur ». */
export function colorsCount(colors: number): string {
  return count(colors, "couleur", "couleurs");
}

/** Recherche sans résultat (étape 2 bis du parcours, même phrase ici). */
export function noMatch(query: string): string {
  return `Aucun tissu ne correspond à « ${query.trim()} »`;
}
