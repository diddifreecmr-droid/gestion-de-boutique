import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apparelShop } from "../../testing/apparelShop";
import { setClock } from "../../testing/expensesApi";
import { json } from "../../testing/fakeApi";
import { renderApp } from "../../testing/renderApp";
import { money, plain } from "../../testing/renderSale";
import { page } from "../../testing/salesFixtures";
import { DAY_SALES, NOW, saleUrl, textileSale, V2_SALES } from "./salesPageFixtures";

beforeEach(() => {
  window.localStorage.clear();
  setClock(NOW);
});
afterEach(() => {
  vi.useRealTimers();
});

/** Vente Prêt-à-porter : 3 chemises à 1 500, « Détail » « 2 M, 1 L ». */
function apparelSale() {
  const base = textileSale(142);
  const [line] = base.lines;
  if (line === undefined) throw new Error("Vente sans ligne");
  const chemise = {
    ...line,
    article_name: "Chemise homme — manches longues",
    sale_mode: "unit",
    quantity: "3",
    stock_quantity: "3",
    stock_unit: "PIECE",
    unit_price: 1_500,
    line_total: 4_500,
    note: "2 M, 1 L",
  };
  return { ...base, lines: [chemise], total: 4_500, paid: 4_500 };
}

describe("fiche d'une vente v2 — Prêt-à-porter", () => {
  it("quantité en pièces et « Détail » de la ligne", async () => {
    const sale = apparelSale();
    const routes = apparelShop("apparel", "owner");
    Object.assign(routes, {
      [saleUrl(sale.id)]: json(200, sale),
      [DAY_SALES]: json(200, page([sale])),
    });
    renderApp(`${V2_SALES}?id=${sale.id}`, routes);
    await screen.findByRole("heading", { level: 1 });
    const articles = within(screen.getByRole("region", { name: "Articles" }));
    expect(plain(articles.getByText(/× /).textContent)).toBe(`3 pièces × ${money(1500)}`);
    expect(articles.getByText("Détail : 2 M, 1 L")).toBeVisible();
  });
});
