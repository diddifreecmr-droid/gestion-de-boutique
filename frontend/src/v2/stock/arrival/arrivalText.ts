/** Textes du Nouvel arrivage v2 (docs/parcours/stock.md) : calculs, résumés, messages. */
import type { PieceWords } from "../../../core/profile/pieceWords";
import { lengthText, metersText, piecesText } from "../../../features/sales/textile";
import { formatMoney, formatQuantity } from "../../../shared/format";
import type { ArrivalCosting, CostedArrivalLine } from "./arrivalCosting";
import { lineTenths, type ArrivalLine } from "./arrivalDraft";

export const ARRIVAL_TITLE = "Nouvel arrivage";
export const ADD_FABRIC = "Ajouter un tissu";
export const VALIDATE_FIRST = "Validez d'abord le tissu en cours.";
export const VALIDATE_LINE = "Valider l'article";
export const VALIDATE_ARRIVAL = "Valider l'arrivage";
export const NO_FABRIC_YET = "Aucun tissu pour l'instant";
export const LINES_LABEL = "Tissus de l'arrivage";
export const TOTAL_TITLE = "Coût total du bon";
export const ABANDON_TITLE = "Abandonner cet arrivage ?";
export const SUPPLIER_REQUIRED = "Indiquez le fournisseur";
export const NO_LINE = "Ajoutez au moins un tissu avant de valider l'arrivage.";
export const OPEN_LINE_INCOMPLETE = "Complétez le tissu en cours avant de valider l'arrivage.";
export const FIX_FIELDS = "Corrigez les champs signalés avant de valider l'arrivage.";
export const DEPOSIT_TOO_HIGH = "L'acompte dépasse le coût total du bon";
export const COST_AMOUNT_REQUIRED = "Indiquez le montant des coûts, ou effacez les notes";
export const ARRIVAL_OFFLINE =
  "Connexion nécessaire : un arrivage s'enregistre en ligne. Votre saisie reste à l'écran.";

/** « 1 050 F/m » (coût ou prix au mètre, forme courte des maquettes). */
export function perMeterText(amount: number): string {
  return `${formatMoney(amount)}/m`;
}

/** « 60 m » ou « 2 rouleaux (60 m) » ; `null` tant que la quantité n'est pas lisible. */
export function receivedText(line: ArrivalLine, words: PieceWords): string | null {
  const tenths = lineTenths(line);
  if (tenths === null) return null;
  if (line.mode === "meter") return metersText(tenths);
  return `${piecesText(line.rolls, words)} (${metersText(tenths)})`;
}

/** Segment « En rouleaux (30 m) ». */
export function rollSegmentLabel(rollLength: string, words: PieceWords): string {
  return `En ${words.many} (${lengthText(rollLength)})`;
}

/** Bandeau « Coût d'achat » de la carte : « 1 050 F/m (vente 1 500 F/m) », ou la raison du vide. */
export function purchaseCostText(line: ArrivalLine, costPerMeter: number | null): string {
  if (costPerMeter === null) return "Quantité et prix du lot à compléter";
  const cost = perMeterText(costPerMeter);
  if (line.article.salePrice === null) return `${cost} (prix de vente non fixé)`;
  return `${cost} (vente ${perMeterText(line.article.salePrice)})`;
}

/** Sous-ligne d'un tissu validé (3 ter) : « 90 m · 1 667 F/m ». */
export function lineSubtitle(
  line: ArrivalLine,
  costed: CostedArrivalLine | undefined,
  words: PieceWords,
): string {
  const received = receivedText(line, words);
  if (received === null || costed === undefined) return "Quantité à préciser";
  return `${received} · ${perMeterText(costed.costPerMeter)}`;
}

/** « 3 tissus · 195 m », « 3 tissus + coûts » quand des coûts sont saisis. */
export function totalSummary(costing: ArrivalCosting, withCosts: boolean): string {
  const n = costing.lines.length;
  const fabrics = `${String(n)} tissu${n > 1 ? "s" : ""}`;
  if (withCosts) return `${fabrics} + coûts`;
  return n === 0 ? fabrics : `${fabrics} · ${metersText(costing.tenths)}`;
}

/** « 1 667 → 1 777 F/m » (coût au mètre, coûts compris). */
export function finalCostText(line: CostedArrivalLine): string {
  if (line.finalPerMeter === null) return "non calculable";
  return `${formatMoney(line.costPerMeter)} → ${perMeterText(line.finalPerMeter)}`;
}

/** Bandeau de la liste du stock (4 bis) : « Arrivage enregistré : 3 tissus, 195 m ». */
export function recordedText(fabrics: number, meters: string): string {
  return `Arrivage enregistré : ${String(fabrics)} tissu${fabrics > 1 ? "s" : ""}, ${formatQuantity(meters, "m")}`;
}

/** Nom de fiche proposé depuis le texte tapé (« velours » → « Velours »). */
export function fabricNameOf(query: string): string {
  const name = query.trim();
  return `${name.charAt(0).toLocaleUpperCase("fr")}${name.slice(1)}`;
}

/** Dernière ligne de la recherche (étape 2) : « Nouveau tissu ? Créer la fiche « Velours » ». */
export function createFabricLabel(query: string): string {
  return `Nouveau tissu ? Créer la fiche « ${fabricNameOf(query)} »`;
}

/** Dernière proposition de la liste des fournisseurs (étape 1) : « Ajouter « Mba » ». */
export const addSupplierLabel = (name: string) => `Ajouter « ${name.trim()} »`;

export function abandonText(count: number): string {
  const s = count > 1 ? "s" : "";
  return `${String(count)} tissu${s} saisi${s} ne ser${count > 1 ? "ont" : "a"} pas enregistré${s}.`;
}
