/**
 * Mots de l'inventaire selon le profil v2 (docs/parcours/stock.md étape 5 ; pret-a-porter.md
 * « Inventaire ») : Textile compte des **tissus** en rouleaux + mètres, Prêt-à-porter des
 * **articles** en pièces (un seul champ). Le nom de ce que l'on stocke vient du profil
 * (`item`, `v2Words`) ; seuls les mots propres au comptage sont ici.
 */
import { noItemMatch, stockSearchLabel } from "../../profile/v2Words";
import { LOOSE_TITLE } from "../StockSections";
import { useV2Profile } from "../../profile/v2ProfileContext";
import type { V2Profile } from "../../profile/v2Profile";

export interface InventoryVocab {
  intro: string;
  searchLabel: string;
  /** Unité affichée dans le champ compté (« m », « pièces », « motos »). */
  countUnit: string;
  /** Nom accessible du champ compté : « Djampar — Rouge : mètres ». */
  countLabel: (name: string) => string;
  /** Nom accessible de la liste d'un groupe : « Comptage du tissu Djampar ». */
  listLabel: (group: string) => string;
  noMatch: (query: string) => string;
  /** Titre des articles hors nomenclature « Tissu — Couleur » (tous, en Motos). */
  looseTitle: string;
}

const capitalized = (text: string) => `${text.charAt(0).toLocaleUpperCase("fr")}${text.slice(1)}`;

/** Unité du champ compté et son nom lu : mètres, sinon l'unité comptée (pièces, motos). */
function countUnit(profile: V2Profile): { short: string; read: string } {
  if (profile.measure === "meter") return { short: "m", read: "mètres" };
  return { short: profile.counted.many, read: profile.counted.many };
}

export function inventoryVocab(profile: V2Profile): InventoryVocab {
  const unit = countUnit(profile);
  return {
    intro: `Comptez et corrigez les quantités. Pour un seul ${profile.item.one}, cherchez-le.`,
    searchLabel: stockSearchLabel(profile),
    countUnit: unit.short,
    countLabel: (name) => `${name} : ${unit.read}`,
    listLabel: (group) => `Comptage ${profile.item.of} ${group}`,
    // Motos : liste à plat « Marque Modèle », sans « Autres articles ».
    looseTitle: profile.vehicleLine ? `${capitalized(profile.item.many)} à compter` : LOOSE_TITLE,
    noMatch: (query) => noItemMatch(profile, query),
  };
}

/** Mots de l'inventaire pour la boutique ouverte (profil v2 fourni par la coquille). */
export function useInventoryVocab(): InventoryVocab {
  return inventoryVocab(useV2Profile());
}
