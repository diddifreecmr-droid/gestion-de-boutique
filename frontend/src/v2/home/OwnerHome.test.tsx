import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axeViolations } from "../../testing/axe";
import { NOW } from "../../testing/dashboard";
import { setClock } from "../../testing/expensesApi";
import { apiError, json } from "../../testing/fakeApi";
import { money, plain } from "../../testing/renderSale";
import { page } from "../../testing/salesFixtures";
import { OWNER_ID, SELLER_ID } from "../../testing/salesServer";
import { matrix, openV2Home, SALES, STOCK, textileSale, V2_HOME, watchRow } from "./homeFixtures";
import { RUPTURES_UNAVAILABLE } from "./OwnerFigures";
import { V2_PROFILES } from "../profile/v2Profile";
import { nothingToWatch } from "../profile/v2Words";
import { STOCK_FAILED } from "./StockWatch";

const NO_STOCK_ALERT = nothingToWatch(V2_PROFILES.textile);

beforeEach(() => {
  window.localStorage.clear();
  setClock(NOW);
});
afterEach(() => {
  vi.useRealTimers();
});

const hero = () => within(screen.getByRole("region", { name: "Ma journée" }));
const tiles = () => screen.findByRole("region", { name: "Chiffres du jour" });
/** Texte de chaque tuile : libellé puis valeur (« Encaissé1 100 000 FCFA »). */
const tileTexts = (region: HTMLElement) =>
  Array.from(region.querySelectorAll("p"), (tile) => plain(tile.textContent));
const stockList = () => screen.findByRole("list", { name: "Stock à surveiller" });

/** Deux ventes du jour : la vendeuse Issa en espèces, puis le gérant à crédit (plus récente). */
const sales = () =>
  json(
    200,
    page([
      textileSale(141, { seller_id: SELLER_ID }),
      textileSale(142, { seller_id: OWNER_ID, kind: "credit" }),
    ]),
  );
const watched = () =>
  json(
    200,
    matrix([
      watchRow("Wax uni", "ok", "40.000"),
      watchRow("Superfine — Gris", "low", "1.500"),
      watchRow("Toyobo — Blanc", "out", "0.000"),
    ]),
  );

describe("accueil v2 du gérant (parcours Accueil, Figma A1)", () => {
  it("toute la boutique, Tableau de bord, dernières ventes avec vendeur, stock, tuiles en bas", async () => {
    const { user, router, container } = openV2Home("owner", {
      [SALES]: sales(),
      [STOCK]: watched(),
    });
    const figures = await tiles();
    expect(hero().getByText("Ventes du jour")).toBeVisible();
    expect(hero().getByText("2 ventes · toute la boutique")).toBeVisible();

    const dashboard = screen.getByRole("button", { name: /^Tableau de bord/ });
    expect(dashboard).toHaveTextContent("2 erreurs signalées à traiter");
    expect(dashboard).toHaveTextContent("Ouvrir");

    const rows = within(screen.getByRole("list", { name: "Dernières ventes" })).getAllByRole(
      "listitem",
    );
    expect(rows.map((row) => plain(row.textContent))).toEqual([
      expect.stringContaining("Wax Fleur de mariage 3 m · Crédit · Aïssatou Bello"),
      expect.stringContaining("Wax Fleur de mariage 3 m · Espèces · Issa"),
    ]);

    const stock = within(await stockList()).getAllByRole("listitem");
    expect(stock.map((row) => plain(row.textContent))).toEqual([
      "Toyobo — Blanc0 mRupture",
      "Superfine — Gris1,5 mStock bas",
    ]);

    expect(tileTexts(figures)).toEqual([
      `Encaissé${money(1_100_000)}`,
      `À recevoir${money(1_800_000)}`,
      "Ruptures1 tissu",
    ]);
    // Les tuiles ferment la page : après le stock à surveiller.
    const after = (await stockList()).compareDocumentPosition(figures);
    expect(after & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole("main").textContent).not.toMatch(/marge|coût|CMP|bénéfice/i);
    expect(await axeViolations(container)).toEqual([]);

    await user.click(dashboard);
    expect(router.state.location.pathname).toBe(`${V2_HOME}/tableau-de-bord`);
    await router.navigate(V2_HOME);
    await user.click(await screen.findByRole("button", { name: "Voir le stock" }));
    expect(router.state.location.pathname).toBe(`${V2_HOME}/stock`);
  });

  it("rien à surveiller : une phrase, tuile « Ruptures » à « Aucune »", async () => {
    openV2Home("owner", {
      [SALES]: sales(),
      [STOCK]: json(200, matrix([watchRow("Wax", "ok", "40.000")])),
    });
    expect(await screen.findByText(NO_STOCK_ALERT)).toBeVisible();
    expect(tileTexts(await tiles())).toContain("RupturesAucune");
  });

  it("stock refusé : le message est affiché dans sa section, les autres blocs restent", async () => {
    openV2Home("owner", {
      [SALES]: sales(),
      [STOCK]: apiError(500, "INTERNAL", "Panne du stock"),
    });
    const message = await screen.findByText(`${STOCK_FAILED} : Panne du stock`);
    expect(message.closest("[role='alert']")).not.toBeNull();
    expect(await screen.findByRole("list", { name: "Dernières ventes" })).toBeVisible();
    expect(tileTexts(await tiles())).toContain(`Ruptures${RUPTURES_UNAVAILABLE}`);
  });
});
