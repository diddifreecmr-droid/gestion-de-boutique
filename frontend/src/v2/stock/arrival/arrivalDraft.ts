/**
 * Brouillon du Nouvel arrivage v2 (docs/parcours/stock.md, étapes 1 à 4). Chaque article reçu
 * est une ligne : Textile au mètre ou en rouleaux (longueur fixée par la fiche du tissu),
 * Prêt-à-porter à la pièce (pret-a-porter.md), avec le **prix du lot** (total, jamais à l'unité :
 * `line_total` exact, T8). Une seule carte ouverte (`openKey`),
 * comme la Nouvelle vente. Le serveur reste juge ; ces contrôles disent quoi corriger.
 */
import { uuidV7 } from "../../../core/api/uuidv7";
import type { ArticleResponse } from "../../../core/gateways/catalogAdminContract";
import type { CatalogArticle } from "../../../core/gateways/catalogContract";
import { stockTenths } from "../../../features/purchasing/costing";
import { parseEntryQuantity } from "../../../features/purchasing/units";
import type { ArrivalMeasure } from "./arrivalVocab";

export interface ArrivalArticle {
  id: string;
  name: string;
  /** Unité comptée : mètres (tissu) ou pièces (prêt-à-porter), celle du profil. */
  measure: ArrivalMeasure;
  /** Longueur d'un rouleau (« 30.0 ») ; `null` : tissu reçu au mètre seulement. */
  rollLength: string | null;
  /** Prix de vente de l'unité (mètre, pièce), comparé au coût ; `null` s'il n'est pas fixé. */
  salePrice: number | null;
  /** Article tel que la recherche l'a servi (stock du lieu) ; `null` pour une fiche créée ici. */
  catalog: CatalogArticle | null;
}

export type ArrivalMode = "meter" | "roll" | "piece";

export interface ArrivalLine {
  key: string;
  article: ArrivalArticle;
  mode: ArrivalMode;
  /** Mètres reçus tapés (« 60 », « 12,5 »), au dixième ; en rouleaux : inutilisé. */
  meters: string;
  /** Rouleaux reçus (mode « roll »). */
  rolls: number;
  /** Pièces reçues tapées (« 60 »), en nombre entier (mode « piece »). */
  pieces: string;
  /** Prix du lot entier (FCFA), tel que tapé. */
  lotPrice: number | null;
}

export type SupplierPayment = "full" | "credit";

export interface ArrivalDraft {
  /** UUIDv7 de l'achat : le même à chaque renvoi (idempotence). */
  purchaseId: string;
  supplier: { id: string; name: string } | null;
  invoiceRef: string;
  /** Date de l'arrivage (AAAA-MM-JJ), le jour par défaut. */
  date: string;
  lines: ArrivalLine[];
  openKey: string | null;
  /** Coûts (transport, portage…) : un montant et des notes, envoyés en frais « other ». */
  costAmount: number | null;
  costNote: string;
  payment: SupplierPayment;
  /** Lieu de réception choisi (Motos) ; `null` : celui réglé pour la boutique (serveur). */
  receptionId: string | null;
  /** Acompte déjà versé (à crédit) ; `null` = rien tapé = 0. */
  deposit: number | null;
}

export function newArrivalDraft(today: string): ArrivalDraft {
  return {
    purchaseId: uuidV7(),
    supplier: null,
    invoiceRef: "",
    date: today,
    lines: [],
    openKey: null,
    costAmount: null,
    costNote: "",
    payment: "full",
    deposit: null,
    receptionId: null,
  };
}

/** Mode de vente et unité de stock d'un article compté dans l'unité du profil. */
const SALE_MODE = { meter: "meter", piece: "unit" } as const;
/** Unités de stock comptées : la pièce (Prêt-à-porter) ou la moto (`UNIT`). */
const STOCK_UNITS = { meter: ["METER"], piece: ["PIECE", "UNIT"] } as const;

/** Article choisi dans la recherche (étape 2) ; une autre unité que celle du profil est refusée. */
export function arrivalArticleOf(article: CatalogArticle, measure: ArrivalMeasure): ArrivalArticle {
  if (article.sale_mode !== SALE_MODE[measure]) {
    throw new Error(
      `« ${article.name} » (vente « ${article.sale_mode} ») ne se compte pas dans l'unité de l'arrivage`,
    );
  }
  return {
    id: article.id,
    name: article.name,
    measure,
    rollLength: article.piece?.length_m ?? null,
    salePrice: article.base_price,
    catalog: article,
  };
}

/** Fiche créée depuis l'arrivage (étape 2 ter) : stock à 0, pas de chiffre de stock à montrer. */
export function arrivalArticleOfCreated(
  article: ArticleResponse,
  measure: ArrivalMeasure,
): ArrivalArticle {
  if (!(STOCK_UNITS[measure] as readonly string[]).includes(article.stock_unit)) {
    throw new Error(
      `« ${article.display_name} » (stock en ${article.stock_unit}) hors de l'unité de l'arrivage`,
    );
  }
  return {
    id: article.id,
    name: article.display_name,
    measure,
    rollLength: article.sold_by_piece ? article.piece_length_m : null,
    salePrice: article.base_price ?? null,
    catalog: null,
  };
}

export function newArrivalLine(article: ArrivalArticle): ArrivalLine {
  const mode = article.measure === "piece" ? "piece" : "meter";
  return { key: uuidV7(), article, mode, meters: "", rolls: 1, pieces: "", lotPrice: null };
}

/** Bascule « Au mètre / En rouleaux » ; en rouleaux sans longueur de rouleau : erreur de câblage. */
export function withArrivalMode(line: ArrivalLine, mode: ArrivalMode): ArrivalLine {
  if ((mode === "piece") !== (line.article.measure === "piece")) {
    throw new Error(`« ${line.article.name} » : mode « ${mode} » hors de l'unité de l'article`);
  }
  if (mode === "roll" && line.article.rollLength === null) {
    throw new Error(`« ${line.article.name} » n'a pas de longueur de rouleau`);
  }
  return { ...line, mode };
}

/** Texte de quantité tapé dans la carte (mètres ou pièces) ; vide en rouleaux (compteur). */
export function typedQuantity(line: ArrivalLine): string {
  if (line.mode === "piece") return line.pieces;
  return line.mode === "meter" ? line.meters : "";
}

/**
 * Quantité reçue en dixièmes de l'unité de stock : mètres (rouleaux × longueur, arrondi comme le
 * serveur) ou pièces (× 10) ; `null` si illisible.
 */
export function lineTenths(line: ArrivalLine): number | null {
  if (line.mode === "piece") {
    const parsed = parseEntryQuantity(line.pieces, "PIECE");
    const piece = { unit: "PIECE", stockUnit: "PIECE", pieceLengthM: null } as const;
    return parsed.ok ? Number(stockTenths({ quantity: parsed.value, ...piece })) : null;
  }
  if (line.mode === "roll") {
    return Number(
      stockTenths({
        quantity: String(line.rolls),
        unit: "PIECE",
        stockUnit: "METER",
        pieceLengthM: line.article.rollLength,
      }),
    );
  }
  const parsed = parseEntryQuantity(line.meters, "METER");
  if (!parsed.ok) return null;
  return Number(
    stockTenths({ quantity: parsed.value, unit: "METER", stockUnit: "METER", pieceLengthM: null }),
  );
}

export interface ArrivalLineIssues {
  quantity?: string;
  price?: string;
}

export const LOT_PRICE_EMPTY = "Indiquez le prix du lot";
export const LOT_PRICE_POSITIVE = "Le prix du lot doit être supérieur à 0";

/** Ce qui manque à la carte pour être validée ; vide = carte complète. */
export function arrivalLineIssues(line: ArrivalLine): ArrivalLineIssues {
  const issues: ArrivalLineIssues = {};
  if (line.mode !== "roll") {
    const parsed = parseEntryQuantity(
      typedQuantity(line),
      line.mode === "piece" ? "PIECE" : "METER",
    );
    if (!parsed.ok) issues.quantity = parsed.error;
  }
  if (line.lotPrice === null) issues.price = LOT_PRICE_EMPTY;
  else if (line.lotPrice < 1) issues.price = LOT_PRICE_POSITIVE;
  return issues;
}

export function arrivalLineComplete(line: ArrivalLine): boolean {
  return Object.keys(arrivalLineIssues(line)).length === 0;
}
