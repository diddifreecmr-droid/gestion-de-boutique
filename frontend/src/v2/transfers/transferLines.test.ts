import { describe, expect, it } from "vitest";
import { transfer } from "./transferFixtures";
import {
  canMoveStock,
  countOf,
  draftTotal,
  groupTransfers,
  lineProblem,
  receiptDefaults,
  receivedOf,
} from "./transferLines";

describe("transferLines — règles des déplacements", () => {
  it("groupe En route, puis Reçu en partie, puis Reçu ; ignore les groupes vides", () => {
    const groups = groupTransfers([
      transfer({ id: "a", status: "received" }),
      transfer({ id: "b", status: "in_transit" }),
      transfer({ id: "c", status: "partially_received" }),
      transfer({ id: "d", status: "in_transit" }),
    ]);
    expect(groups.map((g) => [g.status, g.items.map((t) => t.id)])).toEqual([
      ["in_transit", ["b", "d"]],
      ["partially_received", ["c"]],
      ["received", ["a"]],
    ]);
  });

  it("nombre à envoyer : entier ≥ 1, jamais plus que le stock du départ", () => {
    const line = (count: string) => ({ articleId: "x", name: "HJ125", count });
    expect(countOf(" 3 ")).toBe(3);
    expect([countOf("0"), countOf("1,5"), countOf("")]).toEqual([null, null, null]);
    expect(lineProblem(line("12"), 12, "Garoua-Boulaï")).toBeNull();
    expect(lineProblem(line("13"), 12, "Garoua-Boulaï")).toBe(
      "Pas plus de 12 : stock de Garoua-Boulaï.",
    );
    expect(lineProblem(line("0"), 12, "Garoua")).toBe("Indiquez un nombre de motos (1 ou plus).");
    expect(
      draftTotal({ from: null, to: null, note: "", lines: [line("2"), line("x"), line("3")] }),
    ).toBe(5);
  });

  it("réception : pré-remplie à ce qui reste, de 0 au reste", () => {
    expect(receiptDefaults(transfer())).toEqual({ [transfer().lines[0]?.article_id ?? ""]: "3" });
    expect([receivedOf("0", 3), receivedOf("3", 3), receivedOf("4", 3)]).toEqual([0, 3, null]);
  });

  it("seuls le gérant et le comptable déplacent du stock", () => {
    expect(["owner", "accountant", "seller", "driver"].map(canMoveStock)).toEqual([
      true,
      true,
      false,
      false,
    ]);
  });
});
