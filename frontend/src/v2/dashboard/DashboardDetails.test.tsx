import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NOW } from "../../testing/dashboard";
import { setClock } from "../../testing/expensesApi";
import { apiError, json } from "../../testing/fakeApi";
import { money, plain } from "../../testing/renderSale";
import {
  API,
  dashboardFor,
  EXPENSES_POST,
  expensesFor,
  FLAGGED,
  openV2Dashboard,
  V2_DASHBOARD,
  V2_HOME,
} from "./dashboardFixtures";

beforeEach(() => {
  window.localStorage.clear();
  setClock(NOW);
});
afterEach(() => {
  vi.useRealTimers();
});

const rows = (name: string) =>
  screen.findByRole("list", { name }).then((list) =>
    within(list)
      .getAllByRole("listitem")
      .map((row) => plain(row.textContent)),
  );

const flaggedToday = { cancel_flags: { count: 1, amount: 7_500 } };

describe("Tableau de bord v2 — détails (T2 à T5 bis)", () => {
  it("ventes annulées : compte dans À regarder, puis la liste signalée (flagged=true)", async () => {
    const { user, router, fake } = openV2Dashboard("owner", {
      "GET /dashboard": (query) => json(200, { ...dashboardFor(query), ...flaggedToday }),
    });
    const row = await screen.findByRole("button", { name: /^Ventes annulées/ });
    expect(plain(row.textContent)).toContain(`1 vente annulée${money(7_500)}`);
    await user.click(row);
    expect(router.state.location.search).toBe("?vue=annulees");
    expect(await rows("Ventes annulées")).toEqual([
      expect.stringContaining("Signalée par Issa le 11/11/2026 · Erreur de tissu"),
    ]);
    const flaggedCall = fake.calls.find((call) => call.url.includes("flagged=true"));
    expect(flaggedCall?.url).toContain(`${API}/sales?from=2026-11-11&to=2026-11-11`);
    await user.click(screen.getByRole("button", { name: /^V-000150/ }));
    expect(router.state.location.pathname).toBe(`${V2_HOME}/ventes`);
    expect(router.state.location.search).toContain(FLAGGED.id);
  });

  it("Vendu : par vente (vendeur, annulée barrée), puis par vendeur", async () => {
    const { user, router } = openV2Dashboard();
    await user.click(await screen.findByRole("button", { name: /^Vendu/ }));
    expect(router.state.location.search).toBe("?vue=vendu");
    const bySale = await rows("Par vente");
    expect(bySale).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^V-000141.*Wax Fleur de mariage 3 m · Aïssatou Bello.*FCFA$/),
        expect.stringMatching(/^V-000150.*· Issa.*Annulée$/),
      ]),
    );
    expect(bySale).toHaveLength(2);
    expect(screen.getByRole("radio", { name: "Par vente" })).toHaveAttribute(
      "aria-checked",
      "true",
    );

    await user.click(screen.getByRole("radio", { name: "Par vendeur" }));
    expect(router.state.location.search).toBe("?vue=vendu&par=vendeur");
    expect(await rows("Par vendeur")).toEqual([
      `Issa2 ventes${money(1_840_000)}`,
      `Aïssatou Bello1 vente${money(500_000)}`,
    ]);
    expect(plain(screen.getByRole("definition").textContent)).toBe(money(2_340_000));

    await user.click(screen.getByRole("button", { name: /retour/i }));
    expect(router.state.location.search).toBe("");
    expect(await screen.findByRole("region", { name: "Chiffres de la période" })).toBeVisible();
  });

  it("Marge : total vendu, coût, marge, puis tissu par tissu", async () => {
    const { user } = openV2Dashboard();
    await user.click(await screen.findByRole("button", { name: /^Marge/ }));
    const list = await screen.findByRole("list", { name: "Marge par tissu" });
    expect(plain(list.textContent)).toContain("Djampar3 couleurs · 45 m");
    expect(plain(list.textContent)).toContain(`Marge${money(55_000)}`);
    const total = document.querySelector("dl[aria-label='Marge']");
    expect(plain(total?.textContent ?? "")).toBe(
      `Vendu${money(990_000)}Coût${money(685_000)}Marge${money(305_000)}`,
    );
  });

  it("ajouter une dépense : bandeau et total relu", async () => {
    let total = [45_000];
    const { user, router, fake } = openV2Dashboard(
      "owner",
      { "GET /expenses": (query) => json(200, expensesFor(total)(query)) },
      {
        [EXPENSES_POST]: (call) => {
          total = [45_000, 12_000];
          const body = call.body as { amount: number; spent_on: string; description: string };
          return json(201, {
            ...expensesFor([body.amount])(new URLSearchParams()).items[0],
            ...body,
          });
        },
      },
    );
    expect(await screen.findByText(money(45_000))).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Ajouter une dépense" }));
    expect(router.state.location.search).toBe("?vue=depense");
    await user.click(screen.getByRole("button", { name: "Enregistrer la dépense" }));
    expect((await screen.findAllByText("Le montant est vide")).length).toBeGreaterThan(0);

    await user.type(screen.getByLabelText("Montant"), "12000");
    await user.type(screen.getByLabelText("Notes (facultatif)"), "Loyer");
    await user.click(screen.getByRole("button", { name: "Enregistrer la dépense" }));
    const banner = (await screen.findByText(`Dépense enregistrée : ${money(12_000)}`)).closest(
      "[role='status']",
    );
    expect(plain(banner?.textContent ?? "")).toBe(
      `Dépense enregistrée : ${money(12_000)}Le 11/11/2026 · Loyer.`,
    );
    expect(fake.calls.find((call) => `${call.method} ${call.url}` === EXPENSES_POST)?.body).toEqual(
      {
        amount: 12_000,
        spent_on: "2026-11-11",
        description: "Loyer",
      },
    );
    expect(router.state.location.pathname).toBe(V2_DASHBOARD);
    expect(await screen.findByText(money(57_000))).toBeVisible();
  });

  it("dépense refusée : le message de l'API, la saisie reste", async () => {
    const { user, router } = openV2Dashboard(
      "owner",
      {},
      {
        [EXPENSES_POST]: apiError(422, "VALIDATION", "Montant trop élevé"),
      },
    );
    expect(await screen.findByText(money(45_000))).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Ajouter une dépense" }));
    expect(router.state.location.search).toBe("?vue=depense");
    await user.type(screen.getByLabelText("Montant"), "900");
    await user.click(screen.getByRole("button", { name: "Enregistrer la dépense" }));
    const refused = await screen.findByText("Dépense refusée : Montant trop élevé");
    expect(refused).toHaveAttribute("role", "alert");
    expect(screen.getByLabelText("Montant")).toHaveValue("900");
  });
});
