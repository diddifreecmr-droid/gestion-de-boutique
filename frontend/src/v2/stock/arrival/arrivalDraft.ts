/**
 * Brouillon du Nouvel arrivage v2 (docs/parcours/stock.md, étapes 1 à 4). Chaque tissu reçu est
 * une ligne : au mètre ou en rouleaux (longueur fixée par la fiche du tissu), avec le **prix du
 * lot** (total, jamais au mètre : `line_total` exact, T8). Une seule carte ouverte (`openKey`),
 * comme la Nouvelle vente. Le serveur reste juge ; ces contrôles disent quoi corriger.
 */
import { uuidV7 } from "../../../core/api/uuidv7";
import type { ArticleResponse } from "../../../core/gateways/catalogAdminContract";
import type { CatalogArticle } from "../../../core/gateways/catalogContract";
import { stockTenths } from "../../../features/purchasing/costing";
import { parseEntryQuantity } from "../../../features/purchasing/units";

export interface ArrivalArticle {
  id: string;
  name: string;
  /** Longueur d'un rouleau (« 30.0 ») ; `null` : tissu reçu au mètre seulement. */
  rollLength: string | null;
  /** Prix de vente au mètre, pour le comparer au coût ; `null` s'il n'est pas fixé. */
  salePrice: number | null;
  /** Article tel que la recherche l'a servi (stock du lieu) ; `null` pour une fiche créée ici. */
  catalog: CatalogArticle | null;
}

export type ArrivalMode = "meter" | "roll";

export interface ArrivalLine {
  key: string;
  article: ArrivalArticle;
  mode: ArrivalMode;
  /** Mètres reçus tapés (« 60 », « 12,5 »), au dixième ; en rouleaux : inutilisé. */
  meters: string;
  /** Rouleaux reçus (mode « roll »). */
  rolls: number;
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
  };
}

/** Tissu choisi dans la fenêtre de recherche (étape 2) ; un article à l'unité est refusé. */
export function arrivalArticleOf(article: CatalogArticle): ArrivalArticle {
  if (article.sale_mode !== "meter") {
    throw new Error(`« ${article.name} » ne se compte pas au mètre : hors de l'arrivage Textile`);
  }
  return {
    id: article.id,
    name: article.name,
    rollLength: article.piece?.length_m ?? null,
    salePrice: article.base_price,
    catalog: article,
  };
}

/** Fiche créée depuis l'arrivage (étape 2 ter) : stock à 0, pas de chiffre de stock à montrer. */
export function arrivalArticleOfCreated(article: ArticleResponse): ArrivalArticle {
  if (article.stock_unit !== "METER") {
    throw new Error(`« ${article.display_name} » n'est pas un tissu au mètre`);
  }
  return {
    id: article.id,
    name: article.display_name,
    rollLength: article.sold_by_piece ? article.piece_length_m : null,
    salePrice: article.base_price ?? null,
    catalog: null,
  };
}

export function newArrivalLine(article: ArrivalArticle): ArrivalLine {
  return { key: uuidV7(), article, mode: "meter", meters: "", rolls: 1, lotPrice: null };
}

/** Bascule « Au mètre / En rouleaux » ; en rouleaux sans longueur de rouleau : erreur de câblage. */
export function withArrivalMode(line: ArrivalLine, mode: ArrivalMode): ArrivalLine {
  if (mode === "roll" && line.article.rollLength === null) {
    throw new Error(`« ${line.article.name} » n'a pas de longueur de rouleau`);
  }
  return { ...line, mode };
}

/** Mètres reçus en dixièmes (rouleaux × longueur, arrondi comme le serveur) ; `null` si illisible. */
export function lineTenths(line: ArrivalLine): number | null {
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
  if (line.mode === "meter") {
    const parsed = parseEntryQuantity(line.meters, "METER");
    if (!parsed.ok) issues.quantity = parsed.error;
  }
  if (line.lotPrice === null) issues.price = LOT_PRICE_EMPTY;
  else if (line.lotPrice < 1) issues.price = LOT_PRICE_POSITIVE;
  return issues;
}

export function arrivalLineComplete(line: ArrivalLine): boolean {
  return Object.keys(arrivalLineIssues(line)).length === 0;
}
