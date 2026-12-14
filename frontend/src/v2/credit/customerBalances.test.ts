import { describe, expect, it } from "vitest";
import { nameAndPhone } from "../../features/customers/customerFields";
import { receivable } from "../../testing/receivables";
import { customerBalances, matchesQuery } from "./customerBalances";
import { V120, V124, V131 } from "./creditFixtures";

describe("customerBalances : une ligne par client, reste décroissant", () => {
  it("regroupe les créances en cours d'un client, somme les restes, garde la plus ancienne", () => {
    const [moussa, aminata] = customerBalances([V131, V120, V124]);
    expect(moussa?.name).toBe("Moussa Kamga");
    expect(moussa?.due).toBe(17_000);
    expect(aminata).toMatchObject({
      name: "Aminata Bello",
      due: 9_000,
      sinceDays: 28,
      lastPaymentOn: "2026-11-02",
    });
    expect(aminata?.credits.map((c) => c.sale_number)).toEqual(["V-000124", "V-000131"]);
  });

  it("ignore les créances soldées, annulées ou en perte", () => {
    const settled = receivable({ id: "x", status: "settled", remaining: 0 });
    expect(customerBalances([settled])).toEqual([]);
  });

  it("cherche par nom (sans accents) ou par chiffres du téléphone", () => {
    const [aminata] = customerBalances([V124]);
    if (aminata === undefined) throw new Error("Aucune ligne");
    expect(matchesQuery(aminata, "bello")).toBe(true);
    expect(matchesQuery(aminata, "Áminata")).toBe(true);
    expect(matchesQuery(aminata, "677 12")).toBe(true);
    expect(matchesQuery(aminata, "Moussa")).toBe(false);
    expect(matchesQuery(aminata, "  ")).toBe(true);
  });

  it("client sans numéro (B11) : trouvé par son nom, jamais par des chiffres", () => {
    const base = receivable({ id: "awa" });
    const phoneless = { ...base, customer: { ...base.customer, phone: null } };
    const [awa] = customerBalances([phoneless]);
    if (awa === undefined) throw new Error("Aucune ligne");
    expect(awa.phone).toBeNull();
    expect(matchesQuery(awa, base.customer.name)).toBe(true);
    expect(matchesQuery(awa, "690")).toBe(false);
  });
});

describe("nameAndPhone : ligne « Client » des reçus", () => {
  it("nom — téléphone, ou le nom seul sans numéro", () => {
    expect(nameAndPhone("Awa", "+237690000000")).toBe("Awa — +237690000000");
    expect(nameAndPhone("Awa", null)).toBe("Awa");
  });
});
