/**
 * Ligne d'un véhicule (Motos v2, docs/parcours/motos.md) : **une moto par ligne** — quantité
 * toujours 1, deux motos du même modèle = deux lignes —, couleur choisie dans la liste, numéro
 * de châssis facultatif (unique s'il est saisi : le serveur en juge, `DUPLICATE`), prix total
 * pré-rempli au prix de base et libre. Pas de vente sans stock au lieu de vente : un modèle
 * dont toutes les motos sont déjà dans la vente, ou à 0, est en « Rupture ».
 */
import type { CatalogArticle } from "../../core/gateways/catalogContract";
import type { SoldDetailInput } from "../../core/gateways/salesContract";
import { newLine, unitStock } from "../../features/sales/draft";
import { countAmount, type CountNoun } from "../profile/amounts";
import type { V2Line } from "./saleDraft";

export const COLOR_LABEL = "Couleur";
export const COLOR_HINT = "Choix dans la liste";
export const COLOR_EMPTY = "Choisissez la couleur";
export const COLOR_NONE = "Aucune couleur choisie";
export const CHASSIS_LABEL = "Numéro de châssis (facultatif)";
export const CHASSIS_HINT = "Unique s'il est saisi";
export const CHASSIS_UNREADABLE = "Le numéro de châssis doit contenir des lettres ou des chiffres";
export const CHASSIS_MISSING = "Châssis non saisi";
/** Longueur admise par le serveur (`CHASSIS_MAX_LENGTH`). */
export const CHASSIS_MAX_LENGTH = 64;
export const CHASSIS_TOO_LONG = `Le numéro de châssis ne doit pas dépasser ${String(CHASSIS_MAX_LENGTH)} caractères`;

/** Nouvelle ligne : une moto, prix total = prix de base (modifiable), couleur à choisir. */
export function newVehicleLine(article: CatalogArticle): V2Line {
  if (article.sale_mode !== "unit") {
    throw new Error(`« ${article.name} » se vend en mode « ${article.sale_mode} », pas à l'unité`);
  }
  return {
    ...newLine(article),
    mode: "unit",
    vehicle: true,
    priceKind: "total",
    total: article.base_price,
    note: "",
  };
}

/** Couleur et châssis de la moto (une seule fiche par ligne). */
export function unitOf(line: V2Line) {
  const [unit] = line.units;
  if (!line.vehicle || unit === undefined || line.units.length !== 1 || line.quantity !== 1) {
    throw new Error(`« ${line.article.name} » : ligne de véhicule incohérente`);
  }
  return unit;
}

export function withColor(line: V2Line, color: string): V2Line {
  return { ...line, units: [{ ...unitOf(line), color }] };
}

export function withChassis(line: V2Line, chassis: string): V2Line {
  return { ...line, units: [{ ...unitOf(line), chassis }] };
}

export interface VehicleIssues {
  color?: string;
  chassis?: string;
}

/** Ce qui manque à la moto : la couleur ; un châssis saisi doit être lisible. */
export function vehicleIssues(line: V2Line): VehicleIssues {
  const { color, chassis } = unitOf(line);
  const issues: VehicleIssues = {};
  if (color.trim() === "") issues.color = COLOR_EMPTY;
  const typed = chassis.trim();
  if (typed.length > CHASSIS_MAX_LENGTH) issues.chassis = CHASSIS_TOO_LONG;
  else if (typed !== "" && !/[\p{L}\p{N}]/u.test(typed)) issues.chassis = CHASSIS_UNREADABLE;
  return issues;
}

/** « Rouge · Châssis LBP12A0N04127 », « Rouge · Châssis non saisi ». */
export function vehicleSubtitle(line: V2Line): string {
  const { color, chassis } = unitOf(line);
  const typed = chassis.trim();
  const chassisText = typed === "" ? CHASSIS_MISSING : `Châssis ${typed}`;
  return color.trim() === "" ? chassisText : `${color.trim()} · ${chassisText}`;
}

/** « 1 moto » : la quantité de la ligne, toujours une unité. */
export function vehicleQuantity(line: V2Line, noun: CountNoun): string {
  unitOf(line);
  return countAmount("1", noun);
}

/** Détail envoyé (`details[0]`) : couleur, châssis ou `null` ; jamais de numéro de moteur. */
export function vehicleDetails(line: V2Line): SoldDetailInput[] {
  const { color, chassis } = unitOf(line);
  const typed = chassis.trim();
  return [{ color: color.trim(), chassis_number: typed === "" ? null : typed }];
}

/** Motos déjà dans la vente, par modèle (deux lignes du même modèle = deux motos). */
export function takenByArticle(lines: readonly V2Line[]): ReadonlyMap<string, number> {
  const taken = new Map<string, number>();
  for (const line of lines) taken.set(line.article.id, (taken.get(line.article.id) ?? 0) + 1);
  return taken;
}

/**
 * Motos encore vendables du modèle au lieu de vente, moins celles déjà dans la vente ; `null`
 * quand le chiffre n'est pas servi (la pastille seule décide alors de la rupture).
 */
export function remainingOf(article: CatalogArticle, taken: number): number | null {
  if (article.available === null) return null;
  return unitStock(article) - taken;
}

/** Modèle en rupture ici : plus aucune moto à ajouter (chiffre ou pastille « out »). */
export function soldOut(article: CatalogArticle, taken: number): boolean {
  const remaining = remainingOf(article, taken);
  if (remaining === null) return article.stock_status === "out";
  return remaining <= 0;
}
