import { describe, expect, it } from "vitest";
import { formatMoney, MINUS, NBSP } from "../../shared/format";
import { page as expensePage } from "../../testing/expensesApi";
import { page } from "../../testing/salesFixtures";
import { barHeight } from "./barScale";
import { barName, expenseNotes, shortDay, suppliersLine } from "./dashboardLines";
import {
  choiceLabel,
  periodQuery,
  queryKey,
  readChoice,
  readGroup,
  readView,
} from "./dashboardNav";
import { changeChip, flaggedBy, periodDates, stockWatchText } from "./dashboardText";
import { expenseProblems } from "./useDashboardExpense";
import { MAX_PAGES, readAllSales } from "./soldSales";

const params = (text: string) => new URLSearchParams(text);
const TODAY = "2026-11-11";

describe("adresse du tableau de bord (dashboardNav)", () => {
  it("lit la période, l'écran et le regroupement ; « Aujourd'hui » sans paramètre", () => {
    expect(readChoice(params(""))).toEqual({ key: "today", from: "", to: "" });
    expect(readChoice(params("periode=hier")).key).toBe("yesterday");
    expect(readChoice(params("periode=dates&du=2026-11-01&au=2026-11-05"))).toEqual({
      key: "custom",
      from: "2026-11-01",
      to: "2026-11-05",
    });
    expect(readView(params("vue=annulees"))).toBe("flagged");
    expect(readView(params(""))).toBeNull();
    expect(readGroup(params("par=vendeur"))).toBe("seller");
  });

  it("refuse une valeur inconnue ou des dates illisibles (fail-fast)", () => {
    expect(() => readChoice(params("periode=annee"))).toThrow("Période : valeur inconnue");
    expect(() => readChoice(params("periode=dates&du=hier&au=2026-11-05"))).toThrow("Dates");
    expect(() => readView(params("vue=resultat"))).toThrow("Écran : valeur inconnue");
  });

  it("requête serveur : « 7 derniers jours » = période libre finissant aujourd'hui", () => {
    expect(periodQuery({ key: "month", from: "", to: "" }, TODAY)).toEqual({ period: "month" });
    const week = periodQuery({ key: "last7", from: "", to: "" }, TODAY);
    expect(week).toEqual({ period: "custom", from: "2026-11-05", to: TODAY });
    expect(queryKey(week)).toBe(`custom:2026-11-05:${TODAY}`);
    expect(choiceLabel({ key: "custom", from: "2026-11-01", to: TODAY })).toBe(
      "Du 01/11/2026 au 11/11/2026",
    );
  });
});

describe("textes du tableau de bord", () => {
  it("puce de comparaison : signe, entier, référence", () => {
    expect(changeChip(12, "par rapport à hier")).toBe(`+${NBSP}12${NBSP}% par rapport à hier`);
    expect(changeChip(-13, "par rapport à hier")).toBe(
      `${MINUS}${NBSP}13${NBSP}% par rapport à hier`,
    );
    expect(changeChip(0, "par rapport à hier")).toBe(`0${NBSP}% par rapport à hier`);
    expect(() => changeChip(1.5, "par rapport à hier")).toThrow("non entière");
  });

  it("stock à surveiller, signalement, dates de la période", () => {
    expect(stockWatchText(0, 0)).toBe("Rien à signaler");
    expect(stockWatchText(2, 1)).toBe("2 ruptures · 1 stock bas");
    expect(flaggedBy("Issa", "2026-11-11", "  ")).toBe("Signalée par Issa le 11/11/2026");
    expect(periodDates({ kind: "today", first_day: TODAY, last_day: TODAY, days: 1 })).toBe(
      "Le 11/11/2026",
    );
  });

  it("jours des barres et notes des dépenses", () => {
    expect(shortDay("2026-11-06")).toBe("Ven");
    expect(barName({ day: "2026-11-06", sales: 42_000, margin: 0 })).toBe(
      `Vendredi 6 novembre : ${formatMoney(42_000)}`,
    );
    expect(expenseNotes({ ...expensePage([]), items: [] })).toBe("Aucune dépense notée");
  });

  it("fournisseurs à payer : deux noms au plus, puis « +N »", () => {
    expect(suppliersLine({ total: 0, names: [] })).toBe("Rien à payer");
    expect(suppliersLine({ total: 3, names: ["A", "B", "C", "D"] })).toBe("A, B +2");
  });
});

describe("barres et lectures", () => {
  it("hauteur des barres en pas de 5 %, une vente non nulle se voit toujours", () => {
    expect(barHeight(0, 0)).toBe("h-0");
    expect(barHeight(1, 1_000_000)).toBe("h-1/20");
    expect(barHeight(500, 1_000)).toBe("h-10/20");
    expect(barHeight(1_000, 1_000)).toBe("h-full");
    expect(() => barHeight(2, 1)).toThrow("incohérente");
  });

  it("dépense : montant et date obligatoires, pas de date future", () => {
    expect(expenseProblems({ amount: null, spentOn: "", note: "" }, TODAY)).toEqual({
      amount: "Le montant est vide",
      date: "La date est vide",
    });
    expect(expenseProblems({ amount: 10, spentOn: "2026-11-12", note: "" }, TODAY)).toEqual({
      date: "Une date dans le futur est refusée",
    });
  });

  it("toutes les pages des ventes, sans boucle infinie", async () => {
    let reads = 0;
    const endless = () => {
      reads += 1;
      return Promise.resolve({ ...page([]), next_cursor: "encore" });
    };
    await expect(readAllSales(endless)).rejects.toThrow("trop longue");
    expect(reads).toBe(MAX_PAGES);
  });
});
