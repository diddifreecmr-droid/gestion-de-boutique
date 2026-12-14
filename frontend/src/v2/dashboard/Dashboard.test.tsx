import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axeViolations } from "../../testing/axe";
import { NOW } from "../../testing/dashboard";
import { setClock } from "../../testing/expensesApi";
import { apiError } from "../../testing/fakeApi";
import { money, plain } from "../../testing/renderSale";
import {
  openV2Dashboard,
  TODAY_URL,
  V2_DASHBOARD,
  V2_HOME,
  WEEK_URL,
  YESTERDAY_URL,
} from "./dashboardFixtures";

beforeEach(() => {
  window.localStorage.clear();
  setClock(NOW);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** Grand écran (≥ 1024 px) : `matchMedia` répond vrai, comme `MarginsSection.test`. */
function wideScreen(): void {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: true,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

const kpis = () => screen.findByRole("region", { name: "Chiffres de la période" });
const kpiTexts = async () => Array.from((await kpis()).children, (tile) => plain(tile.textContent));
const watchRows = async () =>
  within(await screen.findByRole("list", { name: "À regarder" }))
    .getAllByRole("listitem")
    .map((row) => plain(row.textContent));

describe("Tableau de bord v2 — téléphone (T0)", () => {
  it("Vendu, Encaissé, Marge sans comparaison ; barres ; À regarder ; dépenses ; axe", async () => {
    const { container } = openV2Dashboard();
    expect(await kpiTexts()).toEqual([
      `Vendu${money(2_340_000)}`,
      `Encaissé${money(1_100_000)}`,
      `Marge${money(610_000)}`,
    ]);
    expect(screen.getByRole("button", { name: "Période : Aujourd'hui" })).toBeVisible();
    expect(
      await screen.findByRole("region", { name: "Ventes des 7 derniers jours" }),
    ).toBeVisible();
    expect(screen.getAllByRole("button", { name: /^[A-Z][a-z]+ \d+ novembre : / })).toHaveLength(7);
    expect(await watchRows()).toEqual([
      expect.stringContaining("Ventes annuléesAucune vente annulée"),
      expect.stringContaining("Stock à surveiller1 rupture · 1 stock bas"),
      expect.stringContaining(`À recevoir des clients4 clients${money(1_800_000)}`),
      expect.stringContaining(
        `À payer aux fournisseursÉts Mbarga, Mbassi Textiles${money(248_000)}`,
      ),
    ]);
    expect(await screen.findByText(money(45_000))).toBeVisible();
    expect(screen.getByText("Électricité (ENEO)")).toBeVisible();
    const page = plain(screen.getByRole("main").textContent);
    expect(page).not.toMatch(/par rapport à|Résultat|Ventes par vendeur|Tissus les plus vendus/);
    expect(await axeViolations(container)).toEqual([]);
  });

  it("À regarder ouvre Stock, Créances et Plus › Fournisseurs", async () => {
    const { user, router } = openV2Dashboard();
    const open = async (name: RegExp, segment: string) => {
      await user.click(await screen.findByRole("button", { name }));
      expect(router.state.location.pathname).toBe(`${V2_HOME}/${segment}`);
      await router.navigate(V2_DASHBOARD);
    };
    await open(/^Stock à surveiller/, "stock");
    await open(/^À recevoir des clients/, "creances");
    await open(/^À payer aux fournisseurs/, "plus/fournisseurs");
  });

  it("changer de période relit les chiffres (Hier, puis 7 derniers jours)", async () => {
    const { user, router, fake } = openV2Dashboard();
    await kpis();
    await user.click(screen.getByRole("button", { name: "Période : Aujourd'hui" }));
    const sheet = screen.getByRole("dialog", { name: "Période" });
    expect(
      within(sheet)
        .getAllByRole("radio")
        .map((radio) => radio.textContent),
    ).toEqual(["Aujourd'hui", "Hier", "7 derniers jours", "Ce mois", "Choisir des dates"]);
    await user.click(within(sheet).getByRole("radio", { name: "Hier" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(router.state.location.search).toBe("?periode=hier");
    await waitFor(async () => {
      expect((await kpiTexts())[0]).toBe(`Vendu${money(500_000)}`);
    });
    expect(fake.count(YESTERDAY_URL)).toBe(1);
    expect(fake.count(TODAY_URL)).toBe(1);

    await user.click(screen.getByRole("button", { name: "Période : Hier" }));
    await user.click(screen.getByRole("radio", { name: "7 derniers jours" }));
    expect(router.state.location.search).toBe("?periode=7-jours");
    expect(await screen.findByRole("button", { name: "Période : 7 derniers jours" })).toBeVisible();
    // Les barres et la période « 7 derniers jours » lisent la même adresse.
    await waitFor(() => {
      expect(fake.count(WEEK_URL)).toBe(2);
    });
  });

  it("dates précises : « Du » après « Au » est refusé, puis la période libre est lue", async () => {
    const { user, router } = openV2Dashboard();
    await kpis();
    await user.click(screen.getByRole("button", { name: "Période : Aujourd'hui" }));
    await user.click(screen.getByRole("radio", { name: "Choisir des dates" }));
    const from = screen.getByLabelText("Du");
    await user.clear(from);
    await user.type(from, "2026-11-10");
    const to = screen.getByLabelText("Au");
    await user.clear(to);
    await user.type(to, "2026-11-01");
    await user.click(screen.getByRole("button", { name: "Voir cette période" }));
    expect(screen.getByRole("dialog")).toBeVisible();
    await user.clear(to);
    await user.type(to, "2026-11-11");
    await user.click(screen.getByRole("button", { name: "Voir cette période" }));
    expect(router.state.location.search).toBe("?periode=dates&du=2026-11-10&au=2026-11-11");
    expect(
      await screen.findByRole("button", { name: "Période : Du 10/11/2026 au 11/11/2026" }),
    ).toBeVisible();
  });
});

describe("Tableau de bord v2 — ordinateur (D0)", () => {
  it("comparaison sous chaque chiffre, ventes par vendeur, tissus les plus vendus", async () => {
    wideScreen();
    openV2Dashboard();
    expect(await kpiTexts()).toEqual([
      `Vendu${money(2_340_000)}+ 12 % par rapport à hier`,
      `Encaissé${money(1_100_000)}Pas de comparaison possible (hier : ${money(0)})`,
      `Marge${money(610_000)}− 13 % par rapport à hier`,
    ]);
    const sellers = await screen.findByRole("list", { name: "Ventes par vendeur" });
    expect(
      within(sellers)
        .getAllByRole("listitem")
        .map((row) => plain(row.textContent)),
    ).toEqual([`Issa2 ventes${money(1_840_000)}`, `Aïssatou Bello1 vente${money(500_000)}`]);
    const fabrics = await screen.findByRole("list", { name: "Tissus les plus vendus" });
    expect(plain(fabrics.textContent)).toBe(`Bazin riche2 couleurs · 12 m${money(960_000)}`);
    expect(plain(screen.getByRole("main").textContent)).not.toMatch(/Résultat/);
  });
});

describe("Tableau de bord v2 — accès et pannes", () => {
  it("vendeur : renvoyé à l'accueil v2, aucun chiffre demandé", async () => {
    const { router, fake } = openV2Dashboard("seller");
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(V2_HOME);
    });
    expect(fake.calls.some((call) => call.url.includes("/dashboard"))).toBe(false);
  });

  it("chiffres refusés : message et « Réessayer », les barres restent", async () => {
    const { user, fake } = openV2Dashboard(
      "owner",
      {},
      {
        [TODAY_URL]: [apiError(500, "INTERNAL", "Panne des chiffres")],
      },
    );
    const message = await screen.findByText("Chiffres indisponibles : Panne des chiffres");
    expect(message.closest("[role='alert']")).not.toBeNull();
    expect(
      await screen.findByRole("region", { name: "Ventes des 7 derniers jours" }),
    ).toBeVisible();
    await user.click(within(message.closest("[role='alert']") as HTMLElement).getByRole("button"));
    await waitFor(() => {
      expect(fake.count(TODAY_URL)).toBe(2);
    });
  });

  it("hors connexion : « Chiffres disponibles avec internet », aucun chiffre montré", async () => {
    openV2Dashboard();
    await kpis();
    window.dispatchEvent(new Event("offline"));
    expect(
      (await screen.findAllByText("Chiffres disponibles avec internet")).length,
    ).toBeGreaterThan(0);
    expect(plain(document.body.textContent)).not.toContain(money(2_340_000));
    window.dispatchEvent(new Event("online"));
    expect((await kpiTexts())[0]).toBe(`Vendu${money(2_340_000)}`);
  });
});
