/**
 * Profils que l'interface v2 sait ouvrir (docs/parcours/pret-a-porter.md, motos.md) : **un seul
 * code** d'écrans, paramétré ici plutôt que par des `if (profil === …)` dispersés. Textile :
 * mètres et rouleaux, couleurs d'un tissu ; Prêt-à-porter : pièces, références d'un article,
 * « Détail » libre sur la ligne de vente ; Motos : une moto par ligne (couleur, châssis), prix
 * libre, stock lu par lieu, déplacements entre lieux.
 */
import type { SaleMode } from "../../core/gateways/salesContract";

export const V2_PROFILE_CODES = ["textile", "apparel", "motos"] as const;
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

/** Ce que l'on compte à l'unité : la pièce (unité de stock `PIECE`) ou la moto (`UNIT`). */
export interface Counted extends Noun {
  unit: "PIECE" | "UNIT";
  /** « à la pièce », « par moto » (coût d'arrivage). */
  per: string;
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
  /** Ce que l'on compte quand `measure` vaut « piece ». */
  counted: Counted;
  /**
   * Ligne d'un véhicule (Motos) : une unité par ligne, couleur au choix, numéro de châssis
   * facultatif, prix total pré-rempli ; pas de vente sans stock au lieu de vente.
   */
  vehicleLine: boolean;
  /** Couleurs proposées sur la ligne d'un véhicule ; vide hors Motos. */
  colors: readonly string[];
  /** Prix libre (`free_price`) : ni prix minimum ni demande de prix au gérant. */
  freePrice: boolean;
  /** Stock lu lieu par lieu (choix du lieu en haut de l'écran Stock) ; sinon toute la boutique. */
  stockByLocation: boolean;
  /** Vente : chercher une vente par numéro, client ou châssis (gérant). */
  salesSearch: boolean;
  /** Déplacements de stock entre lieux (deplacements.md) : tuile du Plus, gérant et comptable. */
  transfers: boolean;
}

const PIECE: Counted = { unit: "PIECE", one: "pièce", many: "pièces", per: "à la pièce" };

/**
 * Couleurs des motos proposées à la vente (choix dans la liste, docs/parcours/motos.md) : cinq
 * au plus, décision du client du 2026-12-14 ; il en demandera d'autres au besoin.
 */
export const MOTO_COLORS = ["Rouge", "Noir", "Bleu", "Blanc", "Gris"] as const;

const PLAIN = {
  vehicleLine: false,
  colors: [],
  freePrice: false,
  stockByLocation: false,
  salesSearch: false,
  transfers: false,
} as const;

export const V2_PROFILES: Readonly<Record<V2ProfileCode, V2Profile>> = {
  textile: {
    code: "textile",
    measure: "meter",
    saleMode: "meter",
    lineNote: false,
    item: { one: "tissu", many: "tissus", of: "du tissu" },
    variant: { one: "couleur", many: "couleurs" },
    searchHint: "Nom du tissu ou de la couleur",
    counted: PIECE,
    ...PLAIN,
  },
  apparel: {
    code: "apparel",
    measure: "piece",
    saleMode: "unit",
    lineNote: true,
    item: { one: "article", many: "articles", of: "de l'article" },
    variant: { one: "référence", many: "références" },
    searchHint: "Nom ou référence",
    counted: PIECE,
    ...PLAIN,
  },
  motos: {
    code: "motos",
    measure: "piece",
    saleMode: "unit",
    lineNote: false,
    item: { one: "modèle", many: "modèles", of: "du modèle" },
    variant: { one: "modèle", many: "modèles" },
    searchHint: "Marque ou modèle",
    counted: { unit: "UNIT", one: "moto", many: "motos", per: "par moto" },
    vehicleLine: true,
    colors: MOTO_COLORS,
    freePrice: true,
    stockByLocation: true,
    salesSearch: true,
    transfers: true,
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
