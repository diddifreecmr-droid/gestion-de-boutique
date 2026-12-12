/** Textes de l'inventaire v2 (docs/parcours/stock.md, étapes 5 à 5 ter ; Figma S5). */
import type { PieceWords } from "../../../core/profile/pieceWords";
import { quantityText, rollsText, signedQuantityText } from "../../../features/stock/quantities";
import { OUT_OF_STOCK } from "../stockText";
import { splitRolls } from "./inventoryCounts";

export const INVENTORY_TITLE = "Inventaire";
export const INVENTORY_INTRO =
  "Comptez et corrigez les quantités. Pour un seul tissu, cherchez-le.";
export const COUNT_SEARCH_LABEL = "Rechercher un tissu";
export const ROLLS_UNIT = "roul.";
export const METRES_UNIT = "m";
export const NO_CHANGE = "Aucune quantité modifiée";
export const FIX_COUNTS = "Corrigez les quantités signalées";
export const CONFIRM_TITLE = "Confirmer l'inventaire ?";
export const CONFIRM_LABEL = "Confirmer l'inventaire";
export const BACK_TO_FIX = "Revenir corriger";
export const CHANGED_LIST = "Articles modifiés";
export const LEAVE_TITLE = "Quitter l'inventaire ?";
export const LEAVE_TEXT = "Les quantités modifiées ne seront pas enregistrées.";
export const LEAVE_LABEL = "Quitter";
export const IN_PROGRESS = "Un inventaire est déjà en cours dans ce lieu.";
export const ABANDON_RESTART = "L'abandonner et recommencer";
export const CONTINUE_OPEN = "Continuer avec cet inventaire";
export const INVENTORY_OFFLINE =
  "Connexion nécessaire : un inventaire s'enregistre en ligne. Vos quantités restent à l'écran.";
export const INVENTORY_CONFLICT =
  "Cet inventaire a été modifié sur un autre appareil pendant votre saisie. Validez à nouveau pour repartir des quantités actuelles.";
export const RECORDED_TITLE = "Inventaire enregistré";
/** Motif global envoyé à la validation (aucun motif par écart dans ce parcours). */
export const GLOBAL_REASON = "Inventaire";

const plural = (n: number, one: string, many: string) => (n > 1 ? many : one);

/** Nom accessible de la liste d'un tissu (« Comptage du tissu Djampar »). */
export const countListLabel = (fabric: string) => `Comptage du tissu ${fabric}`;

/** « Valider l'inventaire (2) ». */
export function validateLabel(changes: number): string {
  return `Valider l'inventaire (${String(changes)})`;
}

/** « 2 changements », « Aucun changement ». */
export function changesText(changes: number): string {
  if (changes === 0) return "Aucun changement";
  return `${String(changes)} ${plural(changes, "changement", "changements")}`;
}

/** « 2 articles modifiés : ». */
export function modifiedText(changes: number): string {
  return `${String(changes)} ${plural(changes, "article modifié", "articles modifiés")} :`;
}

/** « Écart : −8 m » (le signe se lit sans la couleur). */
export function gapText(gap: string, unit: string): string {
  return `Écart : ${signedQuantityText(gap, unit)}`;
}

/** « 6 rouleaux + 12 m » quand la longueur du rouleau est connue, sinon « 118 m ». */
export function quantityWithRolls(
  value: string,
  rollLength: string | null,
  unit: string,
  words: PieceWords,
): string {
  if (rollLength === null) return quantityText(value, unit);
  const rolls = splitRolls(value, rollLength);
  return rolls.count === 0 ? quantityText(rolls.rest, unit) : rollsText(rolls, unit, words);
}

/** Sous-ligne d'une ligne comptée : « Stock : 6 rouleaux + 20 m », « Stock : Rupture ». */
export function stockText(
  value: string,
  rollLength: string | null,
  unit: string,
  words: PieceWords,
): string {
  if (Number(value) === 0) return `Stock : ${OUT_OF_STOCK}`;
  return `Stock : ${quantityWithRolls(value, rollLength, unit, words)}`;
}

/** « 6 rouleaux + 20 m → 6 rouleaux + 12 m » (confirmation, étape 5 bis). */
export function fromToText(
  before: string,
  after: string,
  rollLength: string | null,
  unit: string,
  words: PieceWords,
): string {
  const from = quantityWithRolls(before, rollLength, unit, words);
  return `${from} → ${quantityWithRolls(after, rollLength, unit, words)}`;
}

/** Bandeau de la liste (5 ter) : « Inventaire enregistré : 2 articles corrigés ». */
export function recordedInventoryText(corrected: number): string {
  const what = plural(corrected, "article corrigé", "articles corrigés");
  return `${RECORDED_TITLE} : ${String(corrected)} ${what}`;
}
