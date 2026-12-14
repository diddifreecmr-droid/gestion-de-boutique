import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setClock } from "../../testing/expensesApi";
import { renderApp } from "../../testing/renderApp";
import { plain } from "../../testing/renderSale";
import type { SaleResult } from "../../core/gateways/salesContract";
import { json } from "../../testing/fakeApi";
import { NOW, page, saleCommand } from "../../testing/salesFixtures";
import { addSale, API, saleServer, type SaleRole } from "../../testing/salesServer";
import { V2_SALES } from "./salesPageFixtures";
import { SALES_SEARCH_LABEL } from "./V2SalesPage";

beforeEach(() => {
  window.localStorage.clear();
  setClock(NOW);
});
afterEach(() => {
  vi.useRealTimers();
});

const SALES = `GET ${API}/sales`;
const keyOf = (text: string) => text.toUpperCase().replace(/[^\p{L}\p{N}]/gu, "");
const keysOf = (sale: SaleResult) => [
  keyOf(sale.number),
  ...sale.lines.flatMap((line) => line.details.map((one) => keyOf(one.chassis_number ?? ""))),
];

const HJ_LINE = { article_id: "art-hj125-8", sale_mode: "unit" as const, quantity: "1" };

/** Deux ventes du jour à Garoua : une moto avec châssis, une sans. */
async function openMotosSales(role: SaleRole) {
  const server = saleServer(role);
  const detail = (color: string, chassis: string | null) => ({
    color,
    chassis_number: chassis,
    engine_number: null,
    size: null,
  });
  const withChassis = {
    ...HJ_LINE,
    unit_price: 780_000,
    details: [detail("Rouge", "LBP12A0N04127")],
  };
  const without = { ...HJ_LINE, unit_price: 780_000, details: [detail("Noir", null)] };
  await addSale(server, saleCommand({ lines: [withChassis] }));
  await addSale(server, saleCommand({ lines: [without] }));
  // `GET /sales?q=` : n° ou châssis **entier** (clé sans casse ni signe, `sales/search.py`).
  const routes = new Proxy(server.routes, {
    get(target, key) {
      const at = typeof key === "string" ? key.indexOf(`${SALES}?`) : -1;
      const q =
        at < 0 ? null : new URLSearchParams(String(key).slice(at + SALES.length + 1)).get("q");
      if (q === null) return Reflect.get(target, key) as unknown;
      const found = [...server.sales.values()].filter((sale) => keysOf(sale).includes(keyOf(q)));
      return json(200, page(found));
    },
  });
  return renderApp(V2_SALES, routes);
}

const rows = (name: string) =>
  within(screen.getByRole("list", { name }))
    .getAllByRole("listitem")
    .map((row) => plain(row.textContent));

describe("Ventes v2 — Motos (motos.md « Ventes »)", () => {
  it("chaque vente montre couleur et châssis, « Châssis non saisi » sinon", async () => {
    await openMotosSales("seller");
    await screen.findByRole("list", { name: "Ventes du jour" });
    const shown = rows("Ventes du jour");
    expect(shown).toHaveLength(2);
    expect(
      shown.some((row) => row.includes("Haojue HJ125-8 · Rouge · Châssis LBP12A0N04127")),
    ).toBe(true);
    expect(shown.some((row) => row.includes("Haojue HJ125-8 · Noir · Châssis non saisi"))).toBe(
      true,
    );
    // Recherche par châssis : le gérant seulement.
    expect(screen.queryByLabelText(SALES_SEARCH_LABEL)).toBeNull();
  });

  it("le gérant retrouve une vente par son n° de châssis", async () => {
    const { user } = await openMotosSales("owner");
    await screen.findByRole("list", { name: "Ventes du jour" });
    await user.type(screen.getByLabelText(SALES_SEARCH_LABEL), "lbp-12a0n04127");
    const found = await screen.findByRole("list", { name: "Ventes trouvées" });
    const shown = within(found)
      .getAllByRole("listitem")
      .map((row) => plain(row.textContent));
    expect(shown).toHaveLength(1);
    expect(shown[0]).toContain("Châssis LBP12A0N04127");

    await user.clear(screen.getByLabelText(SALES_SEARCH_LABEL));
    await user.type(screen.getByLabelText(SALES_SEARCH_LABEL), "ZZZ999");
    expect(await screen.findByText(/ZZZ999/)).toBeVisible();
    expect(screen.queryByRole("list", { name: "Ventes trouvées" })).toBeNull();
  });
});
