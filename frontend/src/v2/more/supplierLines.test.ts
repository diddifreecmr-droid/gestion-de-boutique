import { describe, expect, it } from "vitest";
import { NBSP } from "../../shared/format";
import { ARRIVALS, MBARGA, MBASSI, SETTLED_SUPPLIER } from "./moreFixtures";
import {
  arrivalSubtitle,
  arrivalTitle,
  suppliersDue,
  totalDue,
  unpaidSubtitle,
} from "./supplierLines";
import { V2_PROFILES } from "../profile/v2Profile";
import { suggestionsFor } from "./supplierPick";

const ALL = [MBASSI, MBARGA, SETTLED_SUPPLIER];

describe("lignes Arrivages et fournisseurs (P1)", () => {
  it("total à payer et fournisseurs avec un reste, du plus gros au plus petit", () => {
    expect(totalDue(ALL)).toBe(248_000);
    expect(suppliersDue(ALL).map((s) => s.name)).toEqual(["Éts Mbarga", "Mbassi Textiles"]);
  });

  it("arrivages non soldés d'un fournisseur dans la fenêtre lue", () => {
    expect(unpaidSubtitle("sup-mbarga", ARRIVALS)).toBe("1 arrivage non soldé");
    expect(unpaidSubtitle("sup-ok", ARRIVALS)).toBe("arrivages antérieurs non soldés");
  });

  it("titre et sous-titre d'un arrivage", () => {
    expect(arrivalTitle({ invoice_ref: " ", purchase_date: "2026-10-20" })).toBe(
      "Sans n° · 20/10/2026",
    );
    const first = ARRIVALS[0];
    if (first === undefined) throw new Error("fixture vide");
    const { textile, apparel } = V2_PROFILES;
    expect(arrivalSubtitle(first, ALL, textile.item)).toBe(`Éts Mbarga · 1 tissu · 195${NBSP}m`);
    expect(arrivalSubtitle({ ...first, supplier_id: null, lines: [] }, ALL, textile.item)).toBe(
      "Sans fournisseur · 1 tissu",
    );
    const pieces = first.lines.map((line) => ({
      ...line,
      stock_unit: "PIECE",
      stock_quantity: "60",
    }));
    expect(arrivalSubtitle({ ...first, lines: pieces }, ALL, apparel.item)).toBe(
      `Éts Mbarga · 1 article · 60${NBSP}pièces`,
    );
  });

  it("propositions : accents et casse ignorés, inactifs exclus, vide sans saisie", () => {
    expect(suggestionsFor(ALL, "ets").map((s) => s.name)).toEqual(["Éts Mbarga"]);
    expect(suggestionsFor([{ ...MBARGA, active: false }], "mbarga")).toEqual([]);
    expect(suggestionsFor(ALL, "  ")).toEqual([]);
  });
});
