/**
 * Mots de l'inventaire selon le profil v2 (docs/parcours/stock.md étape 5 ; pret-a-porter.md
 * « Inventaire ») : Textile compte des **tissus** en rouleaux + mètres, Prêt-à-porter des
 * **articles** en pièces (un seul champ). Le nom de ce que l'on stocke vient du profil
 * (`item`, `v2Words`) ; seuls les mots propres au comptage sont ici.
 */
import { noItemMatch, stockSearchLabel } from "../../profile/v2Words";
import { useV2Profile } from "../../profile/v2ProfileContext";
import type { V2Profile } from "../../profile/v2Profile";

export interface InventoryVocab {
  intro: string;
  searchLabel: string;
  /** Unité affichée dans le champ compté (« m », « pièces »). */
  countUnit: string;
  /** Nom accessible du champ compté : « Djampar — Rouge : mètres ». */
  countLabel: (name: string) => string;
  /** Nom accessible de la liste d'un groupe : « Comptage du tissu Djampar ». */
  listLabel: (group: string) => string;
  noMatch: (query: string) => string;
}

/** Unité du champ compté et son nom lu, selon ce que le profil compte. */
const COUNT_UNIT: Readonly<Record<V2Profile["measure"], { short: string; read: string }>> = {
  meter: { short: "m", read: "mètres" },
  piece: { short: "pièces", read: "pièces" },
};

export function inventoryVocab(profile: V2Profile): InventoryVocab {
  const unit = COUNT_UNIT[profile.measure];
  return {
    intro: `Comptez et corrigez les quantités. Pour un seul ${profile.item.one}, cherchez-le.`,
    searchLabel: stockSearchLabel(profile),
    countUnit: unit.short,
    countLabel: (name) => `${name} : ${unit.read}`,
    listLabel: (group) => `Comptage ${profile.item.of} ${group}`,
    noMatch: (query) => noItemMatch(profile, query),
  };
}

/** Mots de l'inventaire pour la boutique ouverte (profil v2 fourni par la coquille). */
export function useInventoryVocab(): InventoryVocab {
  return inventoryVocab(useV2Profile());
}
