/**
 * Phrases des écrans v2 qui nomment ce que la boutique stocke (« tissu » en Textile, « article »
 * en Prêt-à-porter), tirées du profil v2 : un seul endroit, aucun texte « tissu » en dur ailleurs.
 */
import type { V2Profile } from "./v2Profile";

/** « Rechercher un tissu » / « Rechercher un article » / « Rechercher un modèle ». */
export const stockSearchLabel = (profile: V2Profile) => `Rechercher un ${profile.item.one}`;

/** « Aucun tissu ne correspond à « kaki » ». */
export const noItemMatch = (profile: V2Profile, query: string) =>
  `Aucun ${profile.item.one} ne correspond à « ${query.trim()} »`;

/** « Aucun tissu en rupture ni en stock bas ». */
export const nothingToWatch = (profile: V2Profile) =>
  `Aucun ${profile.item.one} en rupture ni en stock bas`;

const capital = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

/** Tableau de bord : « Tissus les plus vendus » / « Articles les plus vendus ». */
export const topItemsTitle = (profile: V2Profile) =>
  `${capital(profile.item.many)} les plus vendus`;

/** « Aucun tissu vendu sur la période ». */
export const noItemSold = (profile: V2Profile) => `Aucun ${profile.item.one} vendu sur la période`;

/** Détail de la marge : « Marge par tissu » / « Marge par article ». */
export const marginByItem = (profile: V2Profile) => `Marge par ${profile.item.one}`;

/** Unité des quantités agrégées (marges) : « METER », « PIECE » ou « UNIT » (Motos). */
export const measureUnit = (profile: V2Profile) =>
  profile.measure === "meter" ? "METER" : profile.counted.unit;
