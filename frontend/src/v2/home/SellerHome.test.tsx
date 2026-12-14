import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { formatTime } from "../../shared/format";
import { moneyParts } from "../../shared/ui/cardClasses";
import { axeViolations } from "../../testing/axe";
import { NOW } from "../../testing/dashboard";
import { setClock } from "../../testing/expensesApi";
import { apiError, json } from "../../testing/fakeApi";
import { money, plain } from "../../testing/renderSale";
import { page } from "../../testing/salesFixtures";
import { FIGURES_UNAVAILABLE } from "./HeroCard";
import { openV2Home, SALES, textileSale, V2_HOME, WAX_3M } from "./homeFixtures";
import { NO_SALE_HINT, NO_SALE_YET, SALES_FAILED, SALES_OFFLINE } from "./RecentSales";

beforeEach(() => {
  window.localStorage.clear();
  setClock(NOW);
});
afterEach(() => {
  vi.useRealTimers();
});

const main = () => within(screen.getByRole("main"));
const hero = () => within(screen.getByRole("region", { name: "Ma journée" }));
const recent = () => screen.findByRole("list", { name: "Mes dernières ventes" });
const sixSales = () => Array.from({ length: 6 }, (_, i) => textileSale(141 + i));

describe("accueil v2 du vendeur (parcours Accueil, Figma A0)", () => {
  it("Bonjour, la date, ses ventes du jour, ses 5 dernières ventes ; ni stock ni tuiles", async () => {
    const sales = sixSales();
    const { fake, container } = openV2Home("seller", { [SALES]: json(200, page(sales)) });
    const rows = within(await recent()).getAllByRole("listitem");

    expect(hero().getByText("Bonjour")).toBeVisible();
    expect(hero().getByText("Mercredi 11 novembre")).toBeVisible();
    expect(hero().getByText("Mes ventes du jour")).toBeVisible();
    expect(hero().getByText(plain(moneyParts(6 * WAX_3M).figure))).toBeVisible();
    expect(hero().getByText("FCFA")).toBeVisible();
    expect(hero().getByText("6 ventes")).toBeVisible();

    expect(rows).toHaveLength(5);
    const [first] = rows;
    if (first === undefined) throw new Error("Aucune ligne");
    const time = plain(formatTime(sales[5]?.sold_at ?? ""));
    expect(plain(first.textContent)).toBe(
      `V-000146 · ${time}Wax Fleur de mariage 3 m · Espèces${money(WAX_3M)}`,
    );

    expect(main().queryByText("Tableau de bord")).toBeNull();
    expect(main().queryByRole("heading", { name: "Stock à surveiller" })).toBeNull();
    expect(main().queryByText("Encaissé")).toBeNull();
    expect(screen.getByRole("main").textContent).not.toMatch(/marge|coût|CMP|bénéfice/i);
    const urls = fake.calls.map((call) => call.url);
    expect(urls.some((url) => /\/(dashboard|stock)\b/.test(url))).toBe(false);
    expect(await axeViolations(container)).toEqual([]);
  });

  it("« Nouvelle vente », « Tout voir » et une ligne ouvrent les écrans v2", async () => {
    const { user, router } = openV2Home("seller", { [SALES]: json(200, page(sixSales())) });
    const [first] = within(await recent()).getAllByRole("listitem");
    if (first === undefined) throw new Error("Aucune ligne");
    await user.click(first.querySelector("button") ?? first);
    expect(`${router.state.location.pathname}${router.state.location.search}`).toBe(
      `${V2_HOME}/ventes?id=sale-146`,
    );
    await router.navigate(V2_HOME);
    await user.click(await screen.findByRole("button", { name: "Tout voir" }));
    expect(router.state.location.pathname).toBe(`${V2_HOME}/ventes`);
    await router.navigate(V2_HOME);
    // L'écran Ventes a aussi « Nouvelle vente » : attendre l'accueil avant de cliquer.
    await recent();
    await user.click(await screen.findByRole("button", { name: "Nouvelle vente" }));
    expect(router.state.location.pathname).toBe(`${V2_HOME}/vente/nouvelle`);
  });

  it("début de journée : « Pas encore de vente aujourd'hui », zéro dans la carte", async () => {
    openV2Home("seller", { [SALES]: json(200, page([])) });
    expect(await screen.findByText(NO_SALE_YET)).toBeVisible();
    expect(screen.getByText(NO_SALE_HINT)).toBeVisible();
    expect(hero().getByText("Aucune vente")).toBeVisible();
    expect(hero().getByText("0")).toBeVisible();
    expect(screen.queryByRole("list", { name: "Mes dernières ventes" })).toBeNull();
  });

  it("hors connexion : phrase claire et « Réessayer », aucun chiffre", async () => {
    const { user, fake } = openV2Home("seller", { [SALES]: new TypeError("Failed to fetch") });
    expect(await screen.findByText(SALES_OFFLINE)).toBeVisible();
    expect(hero().getByText(FIGURES_UNAVAILABLE)).toBeVisible();
    expect(screen.queryByRole("list", { name: "Mes dernières ventes" })).toBeNull();
    const before = fake.count(SALES);
    await user.click(screen.getByRole("button", { name: "Réessayer" }));
    await vi.waitFor(() => {
      expect(fake.count(SALES)).toBeGreaterThan(before);
    });
  });

  it("refus du serveur : le message est affiché, jamais un bloc vide", async () => {
    openV2Home("seller", { [SALES]: apiError(500, "INTERNAL", "Panne du serveur") });
    const message = await screen.findByText(`${SALES_FAILED} : Panne du serveur`);
    const alert = message.closest("[role='alert']");
    if (alert === null) throw new Error("Le message d'erreur n'est pas annoncé (role=alert)");
    expect(within(alert as HTMLElement).getByRole("button", { name: "Réessayer" })).toBeVisible();
    expect(hero().getByText(FIGURES_UNAVAILABLE)).toBeVisible();
    expect(hero().getByRole("button", { name: "Nouvelle vente" })).toBeVisible();
  });
});
