import { describe, expect, it } from "vitest";
import { dashboardBody } from "../../testing/dashboard";
import { V2_PROFILES } from "../profile/v2Profile";
import { attentionText, greetingDate, linesSummary, rupturesText, salesDetail } from "./homeText";
import { textileSale } from "./homeFixtures";

const plain = (text: string) => text.replace(/\s/g, " ");

describe("textes de l'accueil v2", () => {
  it("greetingDate : jour de la boutique (Douala), majuscule initiale", () => {
    expect(greetingDate(new Date("2026-12-10T12:00:00Z"))).toBe("Jeudi 10 décembre");
    // 23 h 30 UTC = 00 h 30 à Douala : déjà le lendemain.
    expect(greetingDate(new Date("2026-11-10T23:30:00Z"))).toBe("Mercredi 11 novembre");
    expect(() => greetingDate(new Date("n'importe quoi"))).toThrow("date invalide");
  });

  it("linesSummary : articles et quantités ; une vente sans ligne est refusée", () => {
    const sale = textileSale(1);
    expect(plain(linesSummary(sale.lines))).toBe("Wax Fleur de mariage 3 m");
    expect(() => linesSummary([])).toThrow("Vente sans ligne");
  });

  it("salesDetail : nombre en mots, « toute la boutique » pour le gérant", () => {
    expect(salesDetail(0, false)).toBe("Aucune vente");
    expect(salesDetail(1, false)).toBe("1 vente");
    expect(salesDetail(10, true)).toBe("10 ventes · toute la boutique");
  });

  it("attentionText : erreurs signalées, sinon stock bas, sinon rien à signaler", () => {
    expect(attentionText(dashboardBody())).toBe("2 erreurs signalées à traiter");
    const quiet = dashboardBody({ alerts: { error_reports: 0, price_requests: 0 } });
    expect(attentionText(quiet)).toBe("3 articles sous le seuil");
    const stock = { ...quiet.stock, low_stock: 0 };
    expect(attentionText({ ...quiet, stock })).toBe("Rien à signaler aujourd'hui");
  });

  it("rupturesText : « 2 tissus », « Aucune »", () => {
    const { textile, apparel } = V2_PROFILES;
    expect(rupturesText(2, textile.item)).toBe("2 tissus");
    expect(rupturesText(1, textile.item)).toBe("1 tissu");
    expect(rupturesText(0, textile.item)).toBe("Aucune");
    expect(rupturesText(2, apparel.item)).toBe("2 articles");
  });
});
