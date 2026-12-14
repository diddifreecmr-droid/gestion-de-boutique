/**
 * Brouillon de la Nouvelle vente v2 (docs/parcours/nouvelle-vente.md). Les lignes reprennent
 * `LineDraft` de la v1 (longueur, pièces, prix de l'unité) et ajoutent le **prix saisi en total
 * de ligne** (étape 3 bis, `line_total` exact) et le **« Détail »** libre (Prêt-à-porter,
 * pret-a-porter.md). Une seule carte ouverte à la fois (`openKey`).
 */
import { uuidV7 } from "../../core/api/uuidv7";
import type { CatalogArticle } from "../../core/gateways/catalogContract";
import type { CustomerSummary, SaleMode } from "../../core/gateways/salesContract";
import { linePriceOf } from "../../core/gateways/salesContract";
import { newLine, pricesOf, withMode, type LineDraft } from "../../features/sales/draft";
import { lineTenths, lineTotal } from "../../features/sales/lineQuantity";
import { LENGTH_EMPTY, parseLength, tenthsValue } from "../../features/sales/textile";
import { vehicleIssues, type VehicleIssues } from "./vehicleLine";

/** « Prix au mètre » (ou du rouleau) : `unit_price` ; « Prix total » : `line_total` exact. */
export type PriceKind = "unit" | "total";

export interface V2Line extends LineDraft {
  /** Au mètre ou au rouleau (Textile), à l'unité (Prêt-à-porter : pièces). */
  mode: SaleMode;
  priceKind: PriceKind;
  /** Total de ligne tapé (« Prix total »), gardé tel quel. */
  total: number | null;
  /** « Détail » libre (« 2 M, 1 L ») ; vide : aucun. Sans effet sur le stock. */
  note: string;
  /** Ligne d'un véhicule (Motos) : une moto, couleur et châssis (`vehicleLine.ts`). */
  vehicle: boolean;
}

/** Longueur du « Détail » admise par le serveur (`lines[].note`). */
export const NOTE_MAX_LENGTH = 120;
export const NOTE_TOO_LONG = `Le détail ne doit pas dépasser ${String(NOTE_MAX_LENGTH)} caractères`;

/** Trois choix de paiement (étape 5) ; les modes réels sont résolus à l'envoi. */
export type PaymentChoice = "cash" | "mobile_money" | "credit";

/** Le numéro du client se saisit en Mobile Money (il sert aussi au paiement) et au crédit. */
export const asksPhone = (payment: PaymentChoice) => payment !== "cash";

/** Client de la vente (étape 5) : facultatif, sauf au crédit. */
export interface SaleCustomer {
  /** Nom tapé, ou nom du client choisi. */
  name: string;
  /** Numéro pour cette vente (client existant : sa fiche, modifiable ici) ; en Mobile Money,
   * c'est aussi le numéro du paiement. */
  phone: string;
  existing: CustomerSummary | null;
  /** Vrai dès qu'un client est choisi ou « Ajouter « nom » » appuyé : les propositions se taisent. */
  chosen: boolean;
}

export interface V2SaleDraft {
  /** UUIDv7 de la vente : le même à chaque renvoi (idempotence). */
  saleId: string;
  lines: V2Line[];
  /** Carte ouverte (une seule), `null` quand toutes les lignes sont validées. */
  openKey: string | null;
  payment: PaymentChoice;
  customer: SaleCustomer;
  deposit: number | null;
}

export const EMPTY_CUSTOMER: SaleCustomer = {
  name: "",
  phone: "",
  existing: null,
  chosen: false,
};

export function newV2Draft(): V2SaleDraft {
  return {
    saleId: uuidV7(),
    lines: [],
    openKey: null,
    payment: "cash",
    customer: EMPTY_CUSTOMER,
    deposit: null,
  };
}

/**
 * Nouvelle ligne dans le mode de vente du profil (au mètre en Textile, à la pièce en
 * Prêt-à-porter), prix de base pré-rempli (étape 3) ; un article d'un autre mode est refusé.
 */
export function newV2Line(article: CatalogArticle, saleMode: SaleMode): V2Line {
  if (article.sale_mode !== saleMode) {
    throw new Error(
      `« ${article.name} » se vend en mode « ${article.sale_mode} », pas « ${saleMode} » : hors de cette vente`,
    );
  }
  return {
    ...newLine(article),
    mode: saleMode,
    priceKind: "unit",
    total: null,
    note: "",
    vehicle: false,
  };
}

/** Bascule « Au mètre / Au rouleau » : prix de base de l'unité choisie, total à retaper. */
export function withV2Mode(line: V2Line, mode: "meter" | "piece"): V2Line {
  if (line.mode === mode) return line;
  return { ...line, ...withMode(line, mode), mode, total: null };
}

/** Quantité envoyée (« 2.5 » au mètre, « 2 » en rouleaux ou pièces) ; `null` si illisible. */
export function quantityOf(line: V2Line): string | null {
  if (line.mode !== "meter") return String(line.quantity);
  const tenths = lineTenths(line);
  return tenths === null ? null : tenthsValue(tenths);
}

/** Total de la ligne : tapé tel quel, ou quantité × prix de l'unité (arrondi au franc). */
export function v2LineTotal(line: V2Line): number {
  if (line.priceKind === "total") return line.total ?? 0;
  return lineTotal(line);
}

/** Prix de l'unité dérivé d'un total tapé (demi vers le haut, comme le serveur) ; `null` sans quantité. */
export function derivedUnitPrice(line: V2Line): number | null {
  const quantity = quantityOf(line);
  if (line.total === null || quantity === null) return null;
  return linePriceOf({ article_id: line.article.id, quantity, line_total: line.total }).unit_price;
}

export interface LineIssues extends VehicleIssues {
  length?: string;
  price?: string;
  note?: string;
}

export const PRICE_EMPTY = "Indiquez le prix";
export const PRICE_POSITIVE = "Le prix doit être supérieur à 0";

/** Ce qui manque à la carte pour être validée ; vide = carte complète. */
export function lineIssues(line: V2Line): LineIssues {
  const issues: LineIssues = {};
  if (line.mode === "meter") {
    const length = parseLength(line.length);
    if (!length.ok) issues.length = line.length.trim() === "" ? LENGTH_EMPTY : length.error;
  }
  const price = line.priceKind === "total" ? line.total : line.unitPrice;
  if (price === null) issues.price = PRICE_EMPTY;
  else if (price < 1) issues.price = PRICE_POSITIVE;
  if (line.note.trim().length > NOTE_MAX_LENGTH) issues.note = NOTE_TOO_LONG;
  return line.vehicle ? { ...issues, ...vehicleIssues(line) } : issues;
}

export function lineComplete(line: V2Line): boolean {
  return Object.keys(lineIssues(line)).length === 0;
}

export function saleTotal(lines: readonly V2Line[]): number {
  return lines.reduce((sum, line) => sum + v2LineTotal(line), 0);
}

/** Prix de base de l'unité choisie (aide « Base : 1 500 FCFA »). */
export function basePriceOf(line: V2Line): number | null {
  return pricesOf(line).base;
}
