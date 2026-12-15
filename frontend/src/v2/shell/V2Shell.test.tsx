import { screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { apparelShop, type ShopRole } from "../../testing/apparelShop";
import { dashboardBody, weekBody } from "../../testing/dashboard";
import { expensesFor } from "../dashboard/dashboardFixtures";
import { axeViolations } from "../../testing/axe";
import { json, meBody, type Reply, ROUTES, SHOP_A, tokenBody } from "../../testing/fakeApi";
import { renderApp } from "../../testing/renderApp";

const nav = () => within(screen.getByRole("navigation", { name: "Navigation principale" }));
const header = () => within(screen.getByRole("banner"));

function openTextile(role: ShopRole, path = `/v2/s/${SHOP_A}`) {
  return renderApp(path, apparelShop("textile", role));
}

/** Comme le serveur : la série jour par jour n'est servie que pour 2 jours ou plus (semaine v2). */
function withWeekSeries(routes: Record<string, Reply | Reply[]>): Record<string, Reply | Reply[]> {
  return new Proxy(routes, {
    get(target, key) {
      if (typeof key !== "string") return Reflect.get(target, key) as unknown;
      if (key.includes("/dashboard?") && key.includes("period=custom")) {
        return json(200, dashboardBody({ series: weekBody().series }));
      }
      // Blocs du tableau de bord : sans réponse, l'app se croit hors ligne et relit sans fin.
      if (key.includes("/suppliers")) return json(200, { items: [], next_cursor: null });
      if (key.includes("/expenses?")) {
        return json(200, expensesFor([])(new URLSearchParams(key.split("?")[1])));
      }
      return Reflect.get(target, key) as unknown;
    },
  });
}

describe("coquille v2 — en-tête et barre du bas (Figma 02 Accueil)", () => {
  it.each<ShopRole>(["owner", "seller"])("%s : mêmes onglets, Accueil allumé", async (role) => {
    const { container } = openTextile(role);
    expect(await screen.findByRole("heading", { level: 1, name: "Accueil" })).toBeVisible();
    expect(
      nav()
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["Accueil", "Ventes", "Stock", "Créances", "Plus"]);
    expect(nav().getByRole("link", { name: "Accueil" })).toHaveAttribute("aria-current", "page");
    expect(header().getByText("Mode Maroua")).toBeVisible();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("logo de la boutique en filigrane derrière l'écran, comme la v1", async () => {
    const { container } = openTextile("seller");
    await screen.findByRole("heading", { name: "Accueil" });
    const mark = container.querySelector("[data-testid='shop-watermark']");
    expect(mark).toHaveAttribute("aria-hidden", "true");
    expect(mark).toHaveTextContent("Mode Maroua");
  });

  it("aucune cloche : « Compte » est le seul bouton de l'en-tête", async () => {
    openTextile("seller");
    await screen.findByRole("heading", { name: "Accueil" });
    expect(
      header()
        .getAllByRole("button")
        .map((b) => b.getAttribute("aria-label")),
    ).toEqual(["Mon compte"]);
    expect(screen.queryByRole("button", { name: /Alertes/ })).toBeNull();
  });

  it("un onglet ouvre son écran et s'allume ; Nouvelle vente cache en-tête et barre", async () => {
    const { user, router } = openTextile("seller");
    await user.click(await screen.findByRole("link", { name: "Créances" }));
    expect(router.state.location.pathname).toBe(`/v2/s/${SHOP_A}/creances`);
    // Vendeur : l'onglet Créances est le formulaire de versement (parcours Créances, V0).
    expect(await screen.findByRole("heading", { name: "Enregistrer un versement" })).toBeVisible();
    expect(nav().getByRole("link", { name: "Créances" })).toHaveAttribute("aria-current", "page");
    expect(nav().getByRole("link", { name: "Accueil" })).not.toHaveAttribute("aria-current");
    await router.navigate(`/v2/s/${SHOP_A}/vente/nouvelle`);
    await screen.findByRole("dialog", { name: "Ajouter un article" });
    expect(screen.getByRole("heading", { name: "Nouvelle vente" })).toBeVisible();
    // Parcours Nouvelle vente : la barre du bas est cachée, on sort par « Retour ».
    expect(screen.queryByRole("navigation", { name: "Navigation principale" })).toBeNull();
    // L'en-tête de la boutique (son nom) est caché ; seul le filigrane, décoratif, le porte.
    expect(screen.queryByRole("banner", { name: /Mode Maroua/ })).toBeNull();
    expect(screen.getAllByRole("banner").some((b) => b.textContent.includes("Mode Maroua"))).toBe(
      false,
    );
  });

  it("« Compte » ouvre « Mon compte » v2 (parcours Plus, P10)", async () => {
    const { user, router } = openTextile("seller");
    await screen.findByRole("heading", { name: "Accueil" });
    await user.click(header().getByRole("button", { name: "Mon compte" }));
    expect(router.state.location.pathname).toBe(`/v2/s/${SHOP_A}/plus/compte`);
    expect(await screen.findByRole("heading", { name: "Mon compte" })).toBeVisible();
  });
});

describe("coquille v2 — tableau de bord réservé au gérant", () => {
  it("gérant : tableau de bord affiché, onglet Plus allumé", async () => {
    renderApp(`/v2/s/${SHOP_A}/tableau-de-bord`, withWeekSeries(apparelShop("textile", "owner")));
    // Le titre de la barre est recréé pendant le chargement : on attend qu'il soit stable.
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Tableau de bord" })).toBeVisible();
    });
    expect(nav().getByRole("link", { name: "Plus" })).toHaveAttribute("aria-current", "page");
  });

  it("vendeur : renvoyé à l'accueil v2", async () => {
    const { router } = openTextile("seller", `/v2/s/${SHOP_A}/tableau-de-bord`);
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/v2/s/${SHOP_A}`);
    });
    expect(await screen.findByRole("heading", { name: "Accueil" })).toBeVisible();
    expect(screen.queryByRole("heading", { name: "Tableau de bord" })).toBeNull();
  });
});

describe("coquille v2 — profils", () => {
  it("boutique Prêt-à-porter : ouverte en violet, barre du bas ; Textile en terre", async () => {
    const apparel = renderApp(`/v2/s/${SHOP_A}`, apparelShop("apparel", "owner"));
    expect(await screen.findByRole("heading", { name: "Accueil" })).toBeVisible();
    expect(screen.getByRole("navigation", { name: "Navigation principale" })).toBeVisible();
    expect(document.documentElement.dataset["appProfile"]).toBe("apparel");
    apparel.unmount();
    renderApp(`/v2/s/${SHOP_A}`, apparelShop("textile", "owner"));
    expect(await screen.findByRole("heading", { name: "Accueil" })).toBeVisible();
    expect(document.documentElement.dataset["appProfile"]).toBe("textile");
  });
});

describe("coquille v2 — Motos et boutiques refusées", () => {
  it("boutique Motos (profil par défaut) : la v2 s'ouvre, thème bleu Motos", async () => {
    renderApp(`/v2/s/${SHOP_A}`, {
      [ROUTES.refresh]: json(200, tokenBody("t1")),
      [ROUTES.me]: json(200, meBody()),
    });
    expect(await screen.findByRole("navigation", { name: "Navigation principale" })).toBeVisible();
    expect(screen.queryByRole("heading", { name: "Boutique non prise en charge" })).toBeNull();
    expect(document.documentElement.dataset["appProfile"]).toBe("motos");
  });

  it("boutique dont on n'est pas membre : « Page introuvable »", async () => {
    renderApp(`/v2/s/inconnue`, apparelShop("textile", "owner"));
    expect(await screen.findByRole("heading", { name: "Page introuvable" })).toBeVisible();
  });
});
