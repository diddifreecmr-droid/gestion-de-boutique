/** Textes de la Nouvelle vente v2 : calcul d'une ligne, résumé de la barre du bas. */
import type { PieceWords } from "../../core/profile/pieceWords";
import { lineTenths } from "../../features/sales/lineQuantity";
import { metersText, piecesText } from "../../features/sales/textile";
import { formatMoney } from "../../shared/format";
import { derivedUnitPrice, v2LineTotal, type PaymentChoice, type V2Line } from "./saleDraft";

export const PAYMENT_LABELS: Record<PaymentChoice, string> = {
  cash: "Espèces",
  mobile_money: "Mobile Money",
  credit: "Crédit",
};

/** « 3 m », « 2 rouleaux » ou « 3 pièces » ; `null` tant que la longueur n'est pas lisible. */
export function lineQuantityText(line: V2Line, words: PieceWords): string | null {
  if (line.mode !== "meter") return piecesText(line.quantity, words);
  const tenths = lineTenths(line);
  return tenths === null ? null : metersText(tenths);
}

/** Unité du prix dérivé : « /m », « du rouleau », « /pièce ». */
function perText(line: V2Line, words: PieceWords): string {
  if (line.mode === "meter") return "/m";
  return line.mode === "piece" ? ` ${words.of}` : `/${words.one}`;
}

export interface LineCalc {
  /** « 3 m × 1 500 FCFA », ou « 3 m · ≈ 3 333 FCFA/m » quand le total est tapé (3 bis). */
  detail: string | null;
  total: number;
}

export function lineCalc(line: V2Line, words: PieceWords): LineCalc {
  const quantity = lineQuantityText(line, words);
  const total = v2LineTotal(line);
  if (quantity === null) return { detail: null, total };
  if (line.priceKind === "total") {
    const unit = derivedUnitPrice(line);
    const per = perText(line, words);
    return {
      detail: unit === null ? quantity : `${quantity} · ≈ ${formatMoney(unit)}${per}`,
      total,
    };
  }
  if (line.unitPrice === null) return { detail: quantity, total };
  return { detail: `${quantity} × ${formatMoney(line.unitPrice)}`, total };
}

/** Sous-ligne d'un article validé (3 ter) : le calcul (ou la quantité seule), puis le « Détail ». */
export function lineSubtitle(line: V2Line, words: PieceWords): string {
  const calc = lineCalc(line, words).detail ?? "Quantité à préciser";
  const note = line.note.trim();
  return note === "" ? calc : `${calc} · ${note}`;
}

/** « 1 article · Espèces », « 2 articles · Crédit ». */
export function totalSummary(count: number, payment: PaymentChoice): string {
  return `${String(count)} article${count > 1 ? "s" : ""} · ${PAYMENT_LABELS[payment]}`;
}

/** Recherche d'article (étapes 2, 2 bis). */
export const noMatch = (query: string) => `Aucun article ne correspond à « ${query.trim()} ».`;
export const foundCount = (n: number) =>
  `${String(n)} article${n > 1 ? "s" : ""} trouvé${n > 1 ? "s" : ""}`;

/** Dernière proposition de la liste des clients (étape 6). */
export const addLabel = (name: string) => `Ajouter « ${name.trim()} »`;

/** Boîte « Abandonner cette vente ? » (étape 7). */
export function abandonText(count: number): string {
  const s = count > 1 ? "s" : "";
  return `${String(count)} article${s} saisi${s} ne ser${count > 1 ? "ont" : "a"} pas enregistré${s}.`;
}
