/**
 * Phrases des écrans v2 qui nomment ce que la boutique stocke (« tissu » en Textile, « article »
 * en Prêt-à-porter), tirées du profil v2 : un seul endroit, aucun texte « tissu » en dur ailleurs.
 */
import type { V2Profile } from "./v2Profile";

/** « Rechercher un tissu » / « Rechercher un article ». */
export const stockSearchLabel = (profile: V2Profile) => `Rechercher un ${profile.item.one}`;

/** « Aucun tissu ne correspond à « kaki » ». */
export const noItemMatch = (profile: V2Profile, query: string) =>
  `Aucun ${profile.item.one} ne correspond à « ${query.trim()} »`;

/** « Aucun tissu en rupture ni en stock bas ». */
export const nothingToWatch = (profile: V2Profile) =>
  `Aucun ${profile.item.one} en rupture ni en stock bas`;
