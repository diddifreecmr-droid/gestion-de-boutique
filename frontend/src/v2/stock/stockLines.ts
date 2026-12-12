/**
 * Lignes de l'écran Stock v2 (docs/parcours/stock.md, étape 0) : chaque couleur d'un tissu est
 * un article « Tissu — Couleur » (décision du 2026-11-15) ; la liste les range sous leur tissu,
 * après les articles à surveiller (ruptures puis stock bas). Tout part de `StockLine`, la vue
 * déjà filtrée par rôle (`features/stock/stockView.ts`) : aucun coût n'existe pour le vendeur.
 */
import { groupByFabric, type FabricGroup } from "../../features/catalog/fabricGroups";
import type { StockLine } from "../../features/stock/stockView";

const SEPARATOR = " — ";

export interface FabricLine {
  line: StockLine;
  /** Nom du tissu, ou `null` pour un article hors nomenclature « Tissu — Couleur ». */
  fabric: string | null;
  /** Nom de la couleur, ou le nom entier de l'article sans tissu. */
  color: string;
}

/** « Djampar — Rouge » → tissu « Djampar », couleur « Rouge » ; sans séparateur : tissu `null`. */
export function fabricLine(line: StockLine): FabricLine {
  const at = line.name.lastIndexOf(SEPARATOR);
  if (at <= 0) return { line, fabric: null, color: line.name };
  const fabric = line.name.slice(0, at).trim();
  const color = line.name.slice(at + SEPARATOR.length).trim();
  if (fabric === "" || color === "") return { line, fabric: null, color: line.name };
  return { line, fabric, color };
}

/** Tissus dans l'ordre de la matrice (tri par nom), leurs couleurs dessous. */
export function fabricGroups(lines: readonly StockLine[]): FabricGroup<FabricLine>[] {
  return groupByFabric(lines.map(fabricLine));
}

/** En tête de liste : les ruptures, puis les stocks bas, chacun dans l'ordre de la matrice. */
export function toWatch(lines: readonly StockLine[]): StockLine[] {
  const out = lines.filter((line) => line.status === "out");
  const low = lines.filter((line) => line.status === "low");
  return [...out, ...low];
}

/** Filtre du gérant : tout, stock bas seulement, ruptures seulement. */
export type StockFilter = "all" | "low" | "out";

/** Comparaison sans casse ni accents (« popline » trouve « Popline lourd — Bleu ciel »). */
function fold(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLocaleLowerCase("fr");
}

export function matchesSearch(line: StockLine, query: string): boolean {
  const wanted = fold(query.trim());
  return wanted === "" || fold(line.name).includes(wanted);
}

/** Lignes montrées : la recherche pendant la frappe, puis le filtre du gérant. */
export function visibleLines(
  lines: readonly StockLine[],
  query: string,
  filter: StockFilter,
): StockLine[] {
  return lines.filter(
    (line) => matchesSearch(line, query) && (filter === "all" || line.status === filter),
  );
}

/**
 * Longueur d'un rouleau (étape 0 ter), déduite de la matrice : le serveur compte les rouleaux
 * entiers dans le total et donne le reste ; (total − reste) / rouleaux. `null` sans rouleau
 * entier (tissu au mètre, ou stock sous un rouleau) : la ligne n'est pas affichée.
 */
export function rollLengthOf(line: StockLine): string | null {
  if (line.rolls === null || line.rolls.count === 0) return null;
  const metres = (Number(line.total) - Number(line.rolls.rest)) / line.rolls.count;
  if (!Number.isFinite(metres) || metres <= 0) {
    throw new Error(`Longueur de rouleau incohérente pour « ${line.name} »`);
  }
  return metres.toFixed(3);
}
