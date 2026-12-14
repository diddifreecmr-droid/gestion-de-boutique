/**
 * Mots du Nouvel arrivage selon le profil v2 (docs/parcours/stock.md ; pret-a-porter.md
 * « Arrivage ») : Textile reçoit des **tissus** au mètre ou en rouleaux, Prêt-à-porter des
 * **articles** à la pièce, Motos des **modèles** comptés en motos. Le nom de ce que l'on stocke
 * vient du profil (`item`, `counted`) ; les phrases à élision (« le tissu » / « l'article »,
 * « Nouveau » / « Nouvel ») se déduisent du nom.
 */
import { metersText, tenthsValue } from "../../../features/sales/textile";
import { countAmount } from "../../profile/amounts";
import { useV2Profile } from "../../profile/v2ProfileContext";
import { nounCount, V2_PROFILES, type V2Profile } from "../../profile/v2Profile";

export type ArrivalMeasure = V2Profile["measure"];

export interface ArrivalVocab {
  measure: ArrivalMeasure;
  addItem: string;
  validateFirst: string;
  noItemYet: string;
  linesLabel: string;
  noLine: string;
  openLineIncomplete: string;
  newFileTitle: string;
  costsHint: string;
  finalCostTitle: string;
  /** « 3 tissus », « 1 article ». */
  itemCount: (count: number) => string;
  /** Dernière ligne de la recherche : « Nouveau tissu ? Créer la fiche « Velours » ». */
  createLabel: (name: string) => string;
  abandonText: (count: number) => string;
  /** Quantité reçue en dixièmes de l'unité de stock : « 195 m », « 195 pièces ». */
  quantityText: (tenths: number) => string;
  /** Suffixe d'un coût ou prix de l'unité : « /m », « /pièce », « /moto ». */
  unitSuffix: string;
  /** Unité écrite à côté du champ compté : « pièces », « motos ». */
  countSuffix: string;
  /** Stock d'une fiche créée depuis l'arrivage : « Stock : 0 pièce (fiche créée à l'instant) ». */
  newItemStock: string;
}

/** Ce qui dépend de l'unité comptée : « au mètre » / « à la pièce » / « par moto », quantité. */
type MeasureWords = Pick<
  ArrivalVocab,
  "quantityText" | "unitSuffix" | "countSuffix" | "newItemStock"
> & { per: string };

const fresh = (quantity: string) => `Stock : ${quantity} (fiche créée à l'instant)`;

function measureWords(profile: V2Profile): MeasureWords {
  if (profile.measure === "meter") {
    const meter = { unitSuffix: "/m", countSuffix: "m", newItemStock: fresh("0 m") };
    return { per: "au mètre", quantityText: metersText, ...meter };
  }
  const noun = profile.counted;
  return {
    per: noun.per,
    quantityText: (tenths) => countAmount(tenthsValue(tenths), noun),
    unitSuffix: `/${noun.one}`,
    countSuffix: noun.many,
    newItemStock: fresh(`0 ${noun.one}`),
  };
}

/** Élision devant voyelle : « l'article », « Nouvel article » ; sinon « le tissu », « Nouveau modèle ». */
const VOWEL = /^[aeiouyéèêàâ]/i;
const theOf = (name: string) => (VOWEL.test(name) ? `l'${name}` : `le ${name}`);
const newOf = (name: string) => (VOWEL.test(name) ? `Nouvel ${name}` : `Nouveau ${name}`);

const capitalized = (text: string) => `${text.charAt(0).toLocaleUpperCase("fr")}${text.slice(1)}`;

export function arrivalVocab(profile: V2Profile): ArrivalVocab {
  const { item } = profile;
  const words = { ...measureWords(profile), the: theOf(item.one), newOne: newOf(item.one) };
  const itemCount = (count: number) => nounCount(count, item);
  return {
    measure: profile.measure,
    addItem: `Ajouter un ${item.one}`,
    validateFirst: `Validez d'abord ${words.the} en cours.`,
    noItemYet: `Aucun ${item.one} pour l'instant`,
    linesLabel: `${capitalized(item.many)} de l'arrivage`,
    noLine: `Ajoutez au moins un ${item.one} avant de valider l'arrivage.`,
    openLineIncomplete: `Complétez ${words.the} en cours avant de valider l'arrivage.`,
    newFileTitle: `Nouvelle fiche ${item.one}`,
    costsHint: `Transport, portage, manutention… ajoutés au coût ${words.per} de chaque ${item.one}, selon la valeur du lot.`,
    finalCostTitle: `Coût ${words.per}, coûts compris`,
    itemCount,
    createLabel: (name) => `${words.newOne} ? Créer la fiche « ${name} »`,
    abandonText: (count) => {
      const s = count > 1 ? "s" : "";
      const will = count > 1 ? "ont" : "a";
      return `${itemCount(count)} saisi${s} ne ser${will} pas enregistré${s}.`;
    },
    quantityText: words.quantityText,
    unitSuffix: words.unitSuffix,
    countSuffix: words.countSuffix,
    newItemStock: words.newItemStock,
  };
}

/** Mots de l'arrivage, par unité (textes Textile et tests) ; ceux de la boutique : `useArrivalVocab`. */
export const ARRIVAL_VOCAB: Readonly<Record<ArrivalMeasure, ArrivalVocab>> = {
  meter: arrivalVocab(V2_PROFILES.textile),
  piece: arrivalVocab(V2_PROFILES.apparel),
};

/** Mots de l'arrivage Motos (modèles comptés en motos), pour le bandeau « Arrivage enregistré ». */
export const MOTO_ARRIVAL_VOCAB = arrivalVocab(V2_PROFILES.motos);

/** Mots de l'arrivage pour la boutique ouverte (profil v2 fourni par la coquille). */
export function useArrivalVocab(): ArrivalVocab {
  return arrivalVocab(useV2Profile());
}
