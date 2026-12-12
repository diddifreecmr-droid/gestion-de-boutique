import { describe, expect, it } from "vitest";
import { stockLine, type StockLine } from "../../../features/stock/stockView";
import { COLUMNS, GAROUA } from "../../../testing/stock";
import { ROWS, textileRow, type TextileRow } from "../stockFixtures";
import {
  changeOf,
  changesOf,
  COUNT_EMPTY,
  countedLocation,
  countRows,
  fromThousandths,
  initialDrafts,
  ROLLS_INTEGER,
  splitRolls,
  toThousandths,
} from "./inventoryCounts";

const lines = (rows: readonly TextileRow[] = ROWS): StockLine[] =>
  rows.map((row) => stockLine("owner", textileRow("owner", row), COLUMNS));
const rowOf = (name: string, rows = countRows(lines())) => {
  const found = rows.find((row) => row.line.name === name);
  if (found === undefined) throw new Error(`Ligne absente : ${name}`);
  return found;
};

describe("quantités en millièmes", () => {
  it("convertit sans flottant, dans les deux sens", () => {
    expect(toThousandths("12.500")).toBe(12_500);
    expect(toThousandths("-8.000")).toBe(-8_000);
    expect(fromThousandths(12_500)).toBe("12.5");
    expect(fromThousandths(-8_000)).toBe("-8");
    expect(fromThousandths(0)).toBe("0");
    expect(() => toThousandths("1.2345")).toThrow(/millième/);
  });

  it("découpe en rouleaux entiers + reste", () => {
    expect(splitRolls("200.000", "30.000")).toEqual({ count: 6, rest: "20" });
    expect(splitRolls("12.000", "30.000")).toEqual({ count: 0, rest: "12" });
    expect(() => splitRolls("1", "0")).toThrow(/Longueur de rouleau/);
  });
});

describe("lignes à compter (étape 5)", () => {
  it("longueur du rouleau : la sienne, sinon celle d'une autre couleur du tissu, sinon aucune", () => {
    expect(rowOf("Djampar — Rouge").rollLength).toBe("30.000");
    // Rupture (aucun rouleau entier) : la longueur vient de « Kaki », même tissu.
    expect(rowOf("Popline lourd — Bleu ciel").rollLength).toBe("30.000");
    // Tissu au mètre seulement.
    expect(rowOf("Bazin riche").rollLength).toBeNull();
    expect(rowOf("Djampar — Rouge").theoretical).toBe("200.000");
  });

  it("pré-remplit en rouleaux + mètres, ou en mètres seuls", () => {
    const drafts = initialDrafts(countRows(lines()));
    expect(drafts["art-Djampar — Rouge"]).toEqual({ rolls: "6", metres: "20" });
    expect(drafts["art-Popline lourd — Bleu ciel"]).toEqual({ rolls: "0", metres: "0" });
    expect(drafts["art-Bazin riche"]).toEqual({ rolls: "", metres: "12" });
  });

  it("lieu compté : la première colonne ; aucune ligne : null", () => {
    expect(countedLocation(lines())).toBe(GAROUA);
    expect(countedLocation([])).toBeNull();
  });
});

describe("détection des changements", () => {
  const rouge = rowOf("Djampar — Rouge");
  const bazin = rowOf("Bazin riche");

  it("même quantité : rien ; mètres modifiés : comptage et écart signés", () => {
    expect(changeOf(rouge, { rolls: "6", metres: "20" })).toEqual({ kind: "same" });
    expect(changeOf(rouge, { rolls: "6", metres: "12" })).toEqual({
      kind: "changed",
      counted: "192",
      gap: "-8",
    });
    expect(changeOf(rouge, { rolls: "7", metres: "0,5" })).toEqual({
      kind: "changed",
      counted: "210.5",
      gap: "10.5",
    });
    expect(changeOf(bazin, { rolls: "", metres: "15" })).toEqual({
      kind: "changed",
      counted: "15",
      gap: "3",
    });
  });

  it("saisie illisible : erreur claire, jamais un nombre deviné", () => {
    expect(changeOf(rouge, { rolls: "6,5", metres: "0" })).toEqual({
      kind: "invalid",
      error: ROLLS_INTEGER,
    });
    expect(changeOf(rouge, { rolls: "", metres: "" })).toEqual({
      kind: "invalid",
      error: COUNT_EMPTY,
    });
    expect(changeOf(bazin, { rolls: "", metres: "abc" }).kind).toBe("invalid");
    // Rouleaux seuls, mètres vides : 0 m.
    expect(changeOf(rouge, { rolls: "5", metres: "" })).toEqual({
      kind: "changed",
      counted: "150",
      gap: "-50",
    });
  });

  it("résume les lignes modifiées et signale une saisie illisible", () => {
    const rows = countRows(lines());
    const drafts = {
      ...initialDrafts(rows),
      "art-Djampar — Rouge": { rolls: "6", metres: "12" },
      "art-Popline lourd — Kaki": { rolls: "1", metres: "5" },
    };
    const { changed, invalid } = changesOf(rows, drafts);
    expect(invalid).toBe(false);
    expect(changed.map((change) => [change.row.line.name, change.counted, change.gap])).toEqual([
      ["Djampar — Rouge", "192", "-8"],
      ["Popline lourd — Kaki", "35", "-15"],
    ]);
    expect(changesOf(rows, { ...drafts, "art-Bazin riche": { rolls: "", metres: "x" } }).invalid).toBe(
      true,
    );
  });
});
