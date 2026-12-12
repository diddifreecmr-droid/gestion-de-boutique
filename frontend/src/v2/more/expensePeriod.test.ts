import { describe, expect, it } from "vitest";
import { monthBounds, monthLabel, monthName, monthOf, shiftMonth } from "./expensePeriod";

describe("période des Dépenses v2 (P5)", () => {
  it("mois d'un jour, bornes du mois, mois précédent et suivant au passage d'année", () => {
    expect(monthOf("2026-11-11")).toEqual({ year: 2026, month: 11 });
    expect(monthBounds({ year: 2026, month: 2 })).toEqual({ from: "2026-02-01", to: "2026-02-28" });
    expect(monthBounds({ year: 2026, month: 12 })).toEqual({
      from: "2026-12-01",
      to: "2026-12-31",
    });
    expect(shiftMonth({ year: 2026, month: 1 }, -1)).toEqual({ year: 2025, month: 12 });
    expect(shiftMonth({ year: 2025, month: 12 }, 1)).toEqual({ year: 2026, month: 1 });
  });

  it("libellés : « Ce mois » pour le mois en cours, sinon le mois et l'année", () => {
    const today = { year: 2026, month: 11 };
    expect(monthLabel(today, today)).toBe("Ce mois");
    expect(monthLabel({ year: 2026, month: 10 }, today)).toBe("Octobre 2026");
    expect(monthName({ year: 2026, month: 12 })).toBe("Décembre");
  });

  it("refuse un jour ou un mois invalide (fail-fast)", () => {
    expect(() => monthOf("11/11/2026")).toThrow("jour invalide");
    expect(() => monthBounds({ year: 2026, month: 13 })).toThrow("hors de 1 à 12");
  });
});
