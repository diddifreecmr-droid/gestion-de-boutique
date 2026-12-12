import { describe, expect, it } from "vitest";
import { stockLine } from "../../features/stock/stockView";
import { COLUMNS } from "../../testing/stock";
import { matrix, ROWS, textileRow } from "./stockFixtures";
import { fabricGroups, fabricLine, rollLengthOf, toWatch, visibleLines } from "./stockLines";

const lines = () => matrix("owner").items.map((row) => stockLine("owner", row, COLUMNS));
const byName = (name: string) =>
  stockLine("owner", textileRow("owner", { name, status: "ok", total: "1.000" }), COLUMNS);

describe("lignes de l'écran Stock v2 (parcours Stock, étape 0)", () => {
  it("« Tissu — Couleur » est rangé sous son tissu ; sans séparateur, l'article reste seul", () => {
    expect(fabricLine(byName("Djampar — Rouge"))).toMatchObject({
      fabric: "Djampar",
      color: "Rouge",
    });
    expect(fabricLine(byName("Bazin riche"))).toMatchObject({ fabric: null, color: "Bazin riche" });
    expect(fabricLine(byName(" — Rouge"))).toMatchObject({ fabric: null, color: " — Rouge" });
    expect(fabricGroups(lines()).map((group) => [group.fabric, group.items.length])).toEqual([
      [null, 1],
      ["Djampar", 2],
      ["Popline lourd", 2],
    ]);
  });

  it("« À surveiller » : les ruptures d'abord, puis les stocks bas, dans l'ordre de la liste", () => {
    const rows = [...ROWS].reverse();
    const watched = toWatch(matrix("owner", rows).items.map((r) => stockLine("owner", r, COLUMNS)));
    expect(watched.map((line) => line.name)).toEqual([
      "Popline lourd — Bleu ciel",
      "Popline lourd — Kaki",
    ]);
  });

  it("recherche sans casse ni accents, puis filtre du gérant", () => {
    const names = (query: string, filter: "all" | "low" | "out" = "all") =>
      visibleLines(lines(), query, filter).map((line) => line.name);
    expect(names("POPLINE")).toEqual(["Popline lourd — Bleu ciel", "Popline lourd — Kaki"]);
    expect(names("rouge")).toEqual(["Djampar — Rouge"]);
    expect(names("", "out")).toEqual(["Popline lourd — Bleu ciel"]);
    expect(names("popline", "low")).toEqual(["Popline lourd — Kaki"]);
    expect(names("velours")).toEqual([]);
  });

  it("longueur du rouleau déduite du total ; absente sans rouleau entier ; incohérence levée", () => {
    const named = (name: string) => {
      const line = lines().find((candidate) => candidate.name === name);
      if (line === undefined) throw new Error(`Ligne absente : ${name}`);
      return line;
    };
    expect(rollLengthOf(named("Djampar — Rouge"))).toBe("30.000");
    expect(rollLengthOf(named("Djampar — Jaune"))).toBe("30.000");
    expect(rollLengthOf(named("Popline lourd — Bleu ciel"))).toBeNull();
    expect(rollLengthOf(named("Bazin riche"))).toBeNull();
    const broken = stockLine(
      "owner",
      textileRow("owner", {
        name: "Tergal — Gris",
        status: "ok",
        total: "10.000",
        rolls: { count: 2, rest: "10.000" },
      }),
      COLUMNS,
    );
    expect(() => rollLengthOf(broken)).toThrow(/Longueur de rouleau incohérente/);
  });
});
