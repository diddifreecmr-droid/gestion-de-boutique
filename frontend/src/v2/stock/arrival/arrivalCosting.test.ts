import { describe, expect, it } from "vitest";
import { sumQuantities } from "./arrivalCommand";
import { arrivalCosting, perMeter } from "./arrivalCosting";
import { newArrivalLine, type ArrivalArticle } from "./arrivalDraft";

const TERGAL: ArrivalArticle = {
  id: "a1",
  name: "Tergal — Gris",
  measure: "meter",
  rollLength: "30.0",
  salePrice: 1500,
  catalog: null,
};
const WAX: ArrivalArticle = {
  id: "a2",
  name: "Wax",
  measure: "meter",
  rollLength: null,
  salePrice: null,
  catalog: null,
};

describe("chiffrage de l'arrivage (prix du lot, coûts répartis)", () => {
  it("coût au mètre : prix du lot / mètres, au franc demi vers le haut", () => {
    expect(perMeter(63_000, 600)).toBe(1050);
    expect(perMeter(10_000, 30)).toBe(3333);
    expect(perMeter(5, 20)).toBe(3); // 2,5 → 3
    expect(() => perMeter(100, 0)).toThrow(/aucune longueur/);
  });

  it("coûts répartis au prorata de la valeur des lots, reste au lot le plus cher", () => {
    const tergal = { ...newArrivalLine(TERGAL), meters: "60", lotPrice: 63_000 };
    const wax = { ...newArrivalLine(WAX), meters: "90", lotPrice: 150_000 };
    const costing = arrivalCosting([wax, tergal], 20_000);
    expect(costing.lines.map((line) => [line.feeShare, line.finalPerMeter])).toEqual([
      [14_085, 1823],
      [5_915, 1149],
    ]);
    expect(costing).toMatchObject({
      merchandise: 213_000,
      fees: 20_000,
      total: 233_000,
      tenths: 1500,
    });
  });

  it("en rouleaux : mètres = rouleaux × longueur ; une carte incomplète n'entre pas dans le total", () => {
    const rolls = { ...newArrivalLine(TERGAL), mode: "roll" as const, rolls: 2, lotPrice: 126_000 };
    const empty = newArrivalLine(WAX);
    const costing = arrivalCosting([rolls, empty], 0);
    expect(costing.lines).toHaveLength(1);
    expect(costing.lines[0]).toMatchObject({
      tenths: 600,
      costPerMeter: 2100,
      finalPerMeter: 2100,
    });
  });

  it("somme des quantités servies, sans flottant", () => {
    expect(sumQuantities(["60.000", "90.5", "0.001"])).toBe("150.501");
    expect(() => sumQuantities(["abc"])).toThrow(/illisible/);
  });
});
