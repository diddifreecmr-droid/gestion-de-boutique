/** Textes du Nouvel arrivage v2 (docs/parcours/stock.md) : calculs, résumés, messages. */
import type { PieceWords } from "../../../core/profile/pieceWords";
import { lengthText, metersText, piecesText } from "../../../features/sales/textile";
import { formatMoney, formatQuantity } from "../../../shared/format";
import { piecesAmount } from "../../profile/amounts";
import type { ArrivalCosting, CostedArrivalLine } from "./arrivalCosting";
import { lineTenths, type ArrivalLine } from "./arrivalDraft";
import { ARRIVAL_VOCAB, type ArrivalMeasure, type ArrivalVocab } from "./arrivalVocab";

const TEXTILE = ARRIVAL_VOCAB.meter;

export const ARRIVAL_TITLE = "Nouvel arrivage";
/** Mots Textile (tissus) ; à la pièce, ceux de `ARRIVAL_VOCAB.piece` (`useArrivalVocab`). */
export const ADD_FABRIC = TEXTILE.addItem;
export const VALIDATE_FIRST = TEXTILE.validateFirst;
export const VALIDATE_LINE = "Valider l'article";
export const VALIDATE_ARRIVAL = "Valider l'arrivage";
export const NO_FABRIC_YET = TEXTILE.noItemYet;
export const LINES_LABEL = TEXTILE.linesLabel;
export const TOTAL_TITLE = "Coût total du bon";
export const ABANDON_TITLE = "Abandonner cet arrivage ?";
export const SUPPLIER_REQUIRED = "Indiquez le fournisseur";
export const NO_LINE = TEXTILE.noLine;
export const OPEN_LINE_INCOMPLETE = TEXTILE.openLineIncomplete;
export const FIX_FIELDS = "Corrigez les champs signalés avant de valider l'arrivage.";
export const DEPOSIT_TOO_HIGH = "L'acompte dépasse le coût total du bon";
export const COST_AMOUNT_REQUIRED = "Indiquez le montant des coûts, ou effacez les notes";
export const ARRIVAL_OFFLINE =
  "Connexion nécessaire : un arrivage s'enregistre en ligne. Votre saisie reste à l'écran.";

/** Suffixe d'un coût ou prix de l'unité reçue : « /m » (mètre, rouleaux), « /pièce ». */
function suffixOf(measure: ArrivalMeasure): string {
  return measure === "piece" ? "/pièce" : "/m";
}

/** « 1 050 F/m » ou « 1 050 F/pièce » (forme courte des maquettes). */
export function perMeterText(amount: number, measure: ArrivalMeasure = "meter"): string {
  return `${formatMoney(amount)}${suffixOf(measure)}`;
}

/** « 60 m », « 2 rouleaux (60 m) » ou « 60 pièces » ; `null` tant que la quantité est illisible. */
export function receivedText(line: ArrivalLine, words: PieceWords): string | null {
  const tenths = lineTenths(line);
  if (tenths === null) return null;
  if (line.mode === "piece") return ARRIVAL_VOCAB.piece.quantityText(tenths);
  if (line.mode === "meter") return metersText(tenths);
  return `${piecesText(line.rolls, words)} (${metersText(tenths)})`;
}

/** Segment « En rouleaux (30 m) ». */
export function rollSegmentLabel(rollLength: string, words: PieceWords): string {
  return `En ${words.many} (${lengthText(rollLength)})`;
}

/** Bandeau « Coût d'achat » : « 1 050 F/m (vente 1 500 F/m) », ou la raison du vide. */
export function purchaseCostText(line: ArrivalLine, costPerMeter: number | null): string {
  if (costPerMeter === null) return "Quantité et prix du lot à compléter";
  const { measure, salePrice } = line.article;
  const cost = perMeterText(costPerMeter, measure);
  if (salePrice === null) return `${cost} (prix de vente non fixé)`;
  return `${cost} (vente ${perMeterText(salePrice, measure)})`;
}

/** Sous-ligne d'une ligne validée (3 ter) : « 90 m · 1 667 F/m », « 90 pièces · 1 667 F/pièce ». */
export function lineSubtitle(
  line: ArrivalLine,
  costed: CostedArrivalLine | undefined,
  words: PieceWords,
): string {
  const received = receivedText(line, words);
  if (received === null || costed === undefined) return "Quantité à préciser";
  return `${received} · ${perMeterText(costed.costPerMeter, line.article.measure)}`;
}

/** « 3 tissus · 195 m », « 3 articles · 195 pièces », « … + coûts » quand des coûts sont saisis. */
export function totalSummary(
  costing: ArrivalCosting,
  withCosts: boolean,
  vocab: ArrivalVocab = TEXTILE,
): string {
  const items = vocab.itemCount(costing.lines.length);
  if (withCosts) return `${items} + coûts`;
  return costing.lines.length === 0 ? items : `${items} · ${vocab.quantityText(costing.tenths)}`;
}

/** « 1 667 → 1 777 F/m » (coût de l'unité, coûts compris). */
export function finalCostText(line: CostedArrivalLine, measure: ArrivalMeasure = "meter"): string {
  if (line.finalPerMeter === null) return "non calculable";
  return `${formatMoney(line.costPerMeter)} → ${perMeterText(line.finalPerMeter, measure)}`;
}

/** Bandeau de la liste du stock (4 bis) : « Arrivage enregistré : 3 tissus, 195 m ». */
export function recordedText(fabrics: number, meters: string, unit = "METER"): string {
  if (unit === "PIECE") {
    return `Arrivage enregistré : ${ARRIVAL_VOCAB.piece.itemCount(fabrics)}, ${piecesAmount(meters)}`;
  }
  if (unit !== "METER") throw new Error(`Arrivage enregistré : unité inconnue « ${unit} »`);
  return `Arrivage enregistré : ${TEXTILE.itemCount(fabrics)}, ${formatQuantity(meters, "m")}`;
}

/** Nom de fiche proposé depuis le texte tapé (« velours » → « Velours »). */
export function fabricNameOf(query: string): string {
  const name = query.trim();
  return `${name.charAt(0).toLocaleUpperCase("fr")}${name.slice(1)}`;
}

/** Dernière ligne de la recherche (étape 2) : « Nouveau tissu ? Créer la fiche « Velours » ». */
export function createFabricLabel(query: string, vocab: ArrivalVocab = TEXTILE): string {
  return vocab.createLabel(fabricNameOf(query));
}

/** Dernière proposition de la liste des fournisseurs (étape 1) : « Ajouter « Mba » ». */
export const addSupplierLabel = (name: string) => `Ajouter « ${name.trim()} »`;

export function abandonText(count: number, vocab: ArrivalVocab = TEXTILE): string {
  return vocab.abandonText(count);
}
