/**
 * Comptage de l'inventaire v2 (docs/parcours/stock.md, étape 5) : chaque article reçoit sa
 * quantité actuelle, pré-remplie en rouleaux + mètres quand la longueur du rouleau est connue
 * (par tissu : une couleur reprend la longueur de son tissu), sinon en mètres seuls. Tout se
 * calcule en millièmes (3 décimales de l'API), jamais en flottants. Textile : un seul lieu, la
 * quantité comptée est le total de la matrice (ce que la liste affiche) ; Motos : la quantité
 * du lieu compté (`InventoryScreen`).
 */
import { parseQuantity, toInput } from "../../../features/stock/quantities";
import type { StockLine } from "../../../features/stock/stockView";
import { fabricLine, rollLengthOf, type FabricLine } from "../stockLines";

export interface CountRow extends FabricLine {
  /** Quantité actuelle (« 200.000 »), telle que servie par la matrice. */
  theoretical: string;
  /** Longueur du rouleau du tissu (« 30.000 »), `null` : comptage en mètres seuls. */
  rollLength: string | null;
}

export interface CountDraft {
  rolls: string;
  metres: string;
}
export type Drafts = Readonly<Record<string, CountDraft>>;

export const ROLLS_INTEGER = "Les rouleaux se comptent en nombre entier";
export const COUNT_EMPTY = "La quantité est vide";

const DECIMAL = /^(-?)(\d+)(?:\.(\d+))?$/;

/** « 12.500 » → 12 500 millièmes ; plus fin : rupture de contrat. */
export function toThousandths(value: string): number {
  const match = DECIMAL.exec(value);
  const fraction = match?.[3] ?? "";
  if (match === null || fraction.length > 3) {
    throw new Error(`Quantité hors millième : « ${value} »`);
  }
  const amount = Number(match[2]) * 1000 + Number(fraction.padEnd(3, "0"));
  return match[1] === "-" ? -amount : amount;
}

/** 12 500 → « 12.5 » ; −8 000 → « -8 » (chaîne décimale de l'API). */
export function fromThousandths(value: number): string {
  const abs = Math.abs(value);
  const fraction = String(abs % 1000)
    .padStart(3, "0")
    .replace(/0+$/, "");
  const text = `${String(Math.floor(abs / 1000))}${fraction === "" ? "" : `.${fraction}`}`;
  return value < 0 ? `-${text}` : text;
}

/** Rouleaux entiers et reste d'une quantité, selon la longueur du rouleau. */
export function splitRolls(value: string, rollLength: string): { count: number; rest: string } {
  const length = toThousandths(rollLength);
  if (length <= 0) throw new Error(`Longueur de rouleau invalide : « ${rollLength} »`);
  const total = toThousandths(value);
  const count = Math.floor(total / length);
  return { count, rest: fromThousandths(total - count * length) };
}

/** Longueur du rouleau par tissu : la première couleur qui en a une (stock ≥ 1 rouleau). */
function rollLengths(items: readonly FabricLine[]): Map<string, string> {
  const found = new Map<string, string>();
  for (const item of items) {
    if (item.fabric === null || found.has(item.fabric)) continue;
    const length = rollLengthOf(item.line);
    if (length !== null) found.set(item.fabric, length);
  }
  return found;
}

/** Les lignes à compter, dans l'ordre de la matrice, avec leur longueur de rouleau. */
export function countRows(lines: readonly StockLine[]): CountRow[] {
  const items = lines.map(fabricLine);
  const lengths = rollLengths(items);
  return items.map((item) => {
    const own = item.line.rolls === null ? null : rollLengthOf(item.line);
    const fabric = item.fabric === null ? null : (lengths.get(item.fabric) ?? null);
    const rollLength = item.line.rolls === null ? null : (own ?? fabric);
    return { ...item, theoretical: item.line.total, rollLength };
  });
}

/**
 * Lieu compté : la boutique (Motos : Garoua, pas les entrepôts), sinon la première colonne
 * (Textile : un seul lieu) ; aucun lieu = erreur.
 */
export function countedLocation(lines: readonly StockLine[]): string | null {
  const first = lines[0];
  if (first === undefined) return null;
  const place = first.places.find((one) => one.pointOfSale) ?? first.places[0];
  if (place === undefined) throw new Error("Matrice sans lieu : impossible d'ouvrir un inventaire");
  return place.locationId;
}

/** Saisie initiale : la quantité actuelle, en rouleaux + mètres ou en mètres seuls. */
export function initialDraft(row: CountRow): CountDraft {
  if (row.rollLength === null) return { rolls: "", metres: toInput(row.theoretical) };
  const { count, rest } = splitRolls(row.theoretical, row.rollLength);
  return { rolls: String(count), metres: toInput(rest) };
}

export function initialDrafts(rows: readonly CountRow[]): Drafts {
  return Object.fromEntries(rows.map((row) => [row.line.articleId, initialDraft(row)]));
}

export type Change =
  | { kind: "same" }
  | { kind: "changed"; counted: string; gap: string }
  | { kind: "invalid"; error: string };

const INTEGER = /^\d+$/;

/** Quantité comptée d'une ligne (rouleaux × longueur + mètres), ou l'erreur de saisie. */
export function changeOf(row: CountRow, draft: CountDraft): Change {
  const rolls = draft.rolls.trim();
  const metres = draft.metres.trim();
  if (metres === "" && (row.rollLength === null || rolls === "")) {
    return { kind: "invalid", error: COUNT_EMPTY };
  }
  const parsed = parseQuantity(metres === "" ? "0" : metres, row.line.unit, true);
  if (!parsed.ok) return { kind: "invalid", error: parsed.error };
  let total = toThousandths(parsed.value);
  if (row.rollLength !== null && rolls !== "") {
    if (!INTEGER.test(rolls)) return { kind: "invalid", error: ROLLS_INTEGER };
    total += Number(rolls) * toThousandths(row.rollLength);
  }
  const gap = total - toThousandths(row.theoretical);
  if (gap === 0) return { kind: "same" };
  return { kind: "changed", counted: fromThousandths(total), gap: fromThousandths(gap) };
}

export interface RowChange {
  row: CountRow;
  counted: string;
  gap: string;
}

/** Les lignes modifiées (à envoyer) et la présence d'une saisie illisible. */
export function changesOf(
  rows: readonly CountRow[],
  drafts: Drafts,
): { changed: RowChange[]; invalid: boolean } {
  const changed: RowChange[] = [];
  let invalid = false;
  for (const row of rows) {
    const draft = drafts[row.line.articleId] ?? initialDraft(row);
    const change = changeOf(row, draft);
    if (change.kind === "invalid") invalid = true;
    else if (change.kind === "changed") changed.push({ row, ...change });
  }
  return { changed, invalid };
}
