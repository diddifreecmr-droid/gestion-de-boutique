/**
 * Profils que l'interface v2 sait ouvrir (docs/parcours/pret-a-porter.md) : **un seul code**
 * d'écrans, paramétré ici plutôt que par des `if (profil === …)` dispersés. Textile : mètres et
 * rouleaux, couleurs d'un tissu ; Prêt-à-porter : pièces, références d'un article, « Détail »
 * libre sur la ligne de vente. Ajouter Motos = ajouter une entrée (et ses écarts) ici.
 */
import type { SaleMode } from "../../core/gateways/salesContract";

export const V2_PROFILE_CODES = ["textile", "apparel"] as const;
export type V2ProfileCode = (typeof V2_PROFILE_CODES)[number];

/** Mot décliné (« couleur » / « couleurs »). */
export interface Noun {
  one: string;
  many: string;
}

/** Ce que l'on stocke, avec son complément (« du tissu », « de l'article »). */
export interface ItemNoun extends Noun {
  of: string;
}

export interface V2Profile {
  /** Code du profil servi ; c'est aussi le thème (`data-app-profile`, tokens.css). */
  code: V2ProfileCode;
  /** Unité comptée : mètres (et rouleaux d'une longueur fixée) ou pièces. */
  measure: "meter" | "piece";
  /** Mode de vente des articles vendus par la Nouvelle vente v2. */
  saleMode: Extract<SaleMode, "meter" | "unit">;
  /** Champ « Détail » (texte libre, facultatif) sur la ligne de vente. */
  lineNote: boolean;
  /** Ce que l'on stocke (« tissu », « article ») : titres de groupe, recherches vides. */
  item: ItemNoun;
  /** Déclinaison sous un même nom (« Djampar — Rouge », « Jupe plissée — Jaune »). */
  variant: Noun;
  /** Exemple du champ de recherche du stock. */
  searchHint: string;
}

export const V2_PROFILES: Readonly<Record<V2ProfileCode, V2Profile>> = {
  textile: {
    code: "textile",
    measure: "meter",
    saleMode: "meter",
    lineNote: false,
    item: { one: "tissu", many: "tissus", of: "du tissu" },
    variant: { one: "couleur", many: "couleurs" },
    searchHint: "Nom du tissu ou de la couleur",
  },
  apparel: {
    code: "apparel",
    measure: "piece",
    saleMode: "unit",
    lineNote: true,
    item: { one: "article", many: "articles", of: "de l'article" },
    variant: { one: "référence", many: "références" },
    searchHint: "Nom ou référence",
  },
};

/** Profil v2 d'un code servi ; `null` : la v2 ne sait pas ouvrir cette boutique. */
export function v2ProfileOf(code: string): V2Profile | null {
  return (V2_PROFILE_CODES as readonly string[]).includes(code)
    ? V2_PROFILES[code as V2ProfileCode]
    : null;
}

/** « Couleurs du tissu Djampar », « Références de l'article Jupe plissée ». */
export function variantsOf(profile: V2Profile, name: string): string {
  const many = profile.variant.many;
  return `${many.charAt(0).toUpperCase()}${many.slice(1)} ${profile.item.of} ${name}`;
}

/** « 3 couleurs », « 1 référence ». */
export function nounCount(count: number, noun: Noun): string {
  if (!Number.isSafeInteger(count) || count < 0) {
    throw new Error(`Nombre de ${noun.many} invalide : ${String(count)}`);
  }
  return `${String(count)} ${count > 1 ? noun.many : noun.one}`;
}
