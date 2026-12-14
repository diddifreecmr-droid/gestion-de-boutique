/**
 * Stock lu **lieu par lieu** (Motos v2, docs/parcours/motos.md « Stock », Figma « Variante —
 * stock par lieu ») : en haut, le choix du lieu (la boutique d'abord, puis les autres lieux dans
 * l'ordre réglé, puis « Tous » : Garoua · Garoua-Boulaï · Ngaoundéré · Tous ; Garoua d'office) ; la liste montre la quantité vendable de ce lieu et sa pastille, calculée comme
 * le serveur (`out` à 0 ou moins, `low` strictement sous le seuil, sinon `ok`). « Tous » : la
 * ligne de la matrice telle quelle (total de la boutique).
 */
import type { StockLine, StockStatus } from "../../features/stock/stockView";

/** Choix « Tous » : toute la boutique. */
export const ALL_PLACES = "all";
export const ALL_PLACES_LABEL = "Tous";

export interface PlaceChoice {
  value: string;
  label: string;
}

/** Lieux de la matrice (mêmes colonnes sur chaque ligne) : boutiques, autres lieux, « Tous ». */
export function placeChoices(lines: readonly StockLine[]): PlaceChoice[] {
  const [first] = lines;
  if (first === undefined) return [];
  const shops = first.places.filter((place) => place.pointOfSale);
  const others = first.places.filter((place) => !place.pointOfSale);
  return [
    ...[...shops, ...others].map((place) => ({ value: place.locationId, label: place.name })),
    { value: ALL_PLACES, label: ALL_PLACES_LABEL },
  ];
}

/** Lieu montré d'office : la première boutique (Garoua), sinon le premier lieu, sinon « Tous ». */
export function defaultPlace(lines: readonly StockLine[]): string {
  const places = lines[0]?.places ?? [];
  const shown = places.find((place) => place.pointOfSale) ?? places[0];
  return shown?.locationId ?? ALL_PLACES;
}

/** Pastille d'une quantité au seuil donné, règle du serveur (`stock_matrix.py`). */
export function statusAt(quantity: string, threshold: string): StockStatus {
  const value = Number(quantity);
  const limit = Number(threshold);
  if (!Number.isFinite(value) || !Number.isFinite(limit)) {
    throw new Error(`Quantité ou seuil illisible : « ${quantity} », « ${threshold} »`);
  }
  if (value <= 0) return "out";
  return value < limit ? "low" : "ok";
}

/** La ligne vue depuis un lieu : quantité vendable de ce lieu, pastille recalculée. */
export function atPlace(line: StockLine, placeId: string): StockLine {
  if (placeId === ALL_PLACES) return line;
  const place = line.places.find((candidate) => candidate.locationId === placeId);
  if (place === undefined) {
    throw new Error(`« ${line.name} » : aucun stock lu pour le lieu ${placeId}`);
  }
  return { ...line, total: place.sellable, status: statusAt(place.sellable, line.threshold) };
}

/** Nom du lieu choisi, pour « Articles à Garoua » ; « Tous » : `null`. */
export function placeName(lines: readonly StockLine[], placeId: string): string | null {
  if (placeId === ALL_PLACES) return null;
  const name = lines[0]?.places.find((place) => place.locationId === placeId)?.name;
  if (name === undefined) throw new Error(`Lieu ${placeId} absent de la matrice du stock`);
  return name;
}
