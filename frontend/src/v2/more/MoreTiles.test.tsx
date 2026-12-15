import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axeViolations } from "../../testing/axe";
import { setClock } from "../../testing/expensesApi";
import { ROUTES } from "../../testing/fakeApi";
import { NOW, openV2More, V2_HOME, V2_MORE } from "./moreFixtures";

beforeEach(() => {
  window.localStorage.clear();
  setClock(NOW);
});
afterEach(() => {
  vi.useRealTimers();
});

const HIDDEN = /Clients|Journal|Import/;

describe("Plus v2 — tuiles par rôle (parcours Plus, P0 / P0 bis)", () => {
  it("gérant : quatre tuiles, rien d'autre ; chacune ouvre son écran", async () => {
    const { user, router, container } = openV2More("owner");
    const tiles = within(await screen.findByRole("navigation", { name: "Raccourcis" }));
    expect(tiles.getAllByRole("button").map((b) => b.textContent)).toEqual([
      "Tableau de bord",
      "Arrivages et fournisseurs",
      "Dépenses",
      "Réglages",
    ]);
    expect(screen.getByRole("main").textContent).not.toMatch(HIDDEN);
    expect(screen.queryByText("Se déconnecter")).toBeNull();
    expect(await axeViolations(container)).toEqual([]);

    await user.click(tiles.getByRole("button", { name: "Réglages" }));
    expect(router.state.location.pathname).toBe(`${V2_MORE}/reglages`);
    const settings = within(await screen.findByRole("list", { name: "Réglages de la boutique" }));
    expect(settings.getAllByRole("button").map((b) => plainText(b))).toEqual([
      "BoutiqueNom et logo",
      "VendeursAjouter, nouveau code, retirer",
      "Mon compteNom, téléphone, code secret",
    ]);
    await user.click(screen.getByRole("button", { name: "Retour" }));
    await user.click(await screen.findByRole("button", { name: "Tableau de bord" }));
    expect(router.state.location.pathname).toBe(`${V2_HOME}/tableau-de-bord`);
  });

  it("vendeur : seulement « Mon compte » et « Se déconnecter »", async () => {
    const { user, fake } = openV2More("seller", V2_MORE, {
      [ROUTES.logout]: new Response(null, { status: 204 }),
    });
    const rows = within(await screen.findByRole("list", { name: "Mon compte" }));
    expect(rows.getAllByRole("button").map((b) => plainText(b))).toEqual([
      "Mon compteNom, téléphone, code secret",
      "Se déconnecter",
    ]);
    expect(screen.queryByRole("navigation", { name: "Raccourcis" })).toBeNull();
    expect(screen.getByRole("main").textContent).not.toMatch(HIDDEN);

    await user.click(rows.getByRole("button", { name: "Se déconnecter" }));
    const dialog = await screen.findByRole("dialog", { name: "Se déconnecter ?" });
    await user.click(within(dialog).getByRole("button", { name: "Se déconnecter" }));
    // Déconnecté depuis la v2 : la connexion ramènera à la v2.
    expect(
      await screen.findByRole("heading", { name: "Connexion — nouvelle interface" }),
    ).toBeVisible();
    expect(fake.count(ROUTES.logout)).toBe(1);
  });

  it.each(["fournisseurs", "depenses", "reglages", "reglages/vendeurs"])(
    "vendeur sur plus/%s : renvoyé à l'accueil v2",
    async (segment) => {
      const { router } = openV2More("seller", `${V2_MORE}/${segment}`);
      await waitFor(() => {
        expect(router.state.location.pathname).toBe(V2_HOME);
      });
      expect(await screen.findByRole("heading", { name: "Accueil" })).toBeVisible();
    },
  );
});

describe("Plus v2 — Mon compte (P10)", () => {
  it("nom, téléphone, rôle ; « Changer mon code secret » ouvre l'écran existant", async () => {
    const { user, router, container } = openV2More("owner", `${V2_MORE}/compte`);
    const card = within(await screen.findByRole("region", { name: "Mon compte" }));
    expect(card.getByText("Awa Bello")).toBeVisible();
    expect(card.getByText("+237677001122")).toBeVisible();
    expect(card.getByText("Propriétaire")).toBeVisible();
    expect(screen.getByRole("button", { name: "Se déconnecter" })).toBeVisible();
    expect(await axeViolations(container)).toEqual([]);
    await user.click(screen.getByRole("button", { name: "Changer mon code secret" }));
    expect(router.state.location.pathname).toBe("/changer-code");
  });
});

function plainText(element: HTMLElement): string {
  return element.textContent.replace(/\s+/g, " ").trim();
}
