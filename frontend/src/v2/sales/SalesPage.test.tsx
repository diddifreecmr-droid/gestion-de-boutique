import { screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axeViolations } from "../../testing/axe";
import { setClock } from "../../testing/expensesApi";
import { apiError, json } from "../../testing/fakeApi";
import { money, plain } from "../../testing/renderSale";
import { page } from "../../testing/salesFixtures";
import { OWNER_ID, SELLER_ID } from "../../testing/salesServer";
import { NEXT_DAY, PREVIOUS_DAY } from "./DayPicker";
import { DEDUCTED } from "./DayFigures";
import {
  DAY_SALES,
  daySales,
  FLAGGED_SALES,
  flagged,
  NOW,
  openV2Sales,
  saleUrl,
  textileSale,
  V2_SALES,
  WAX_3M,
} from "./salesPageFixtures";
import { FLAGGED_LABEL, LIST_FAILED, LIST_OFFLINE, NO_SALE_THAT_DAY } from "./SalesList";

beforeEach(() => {
  window.localStorage.clear();
  setClock(NOW);
});
afterEach(() => {
  vi.useRealTimers();
});

const list = () => screen.findByRole("list", { name: "Ventes du jour" });
const figures = () => within(screen.getByRole("region", { name: "Chiffres du jour" }));
const rowTexts = async () =>
  within(await list())
    .getAllByRole("listitem")
    .map((row) => plain(row.textContent));

/** Deux ventes du vendeur, la 2ᵉ signalée annulée : les chiffres du serveur l'excluent. */
function sellerDay() {
  const kept = textileSale(141, { seller_id: SELLER_ID });
  const struck = flagged(textileSale(142, { seller_id: SELLER_ID }), SELLER_ID, null);
  return page([kept, struck], { totals: { count: 1, total: WAX_3M, paid: WAX_3M } });
}

describe("écran Ventes v2 du vendeur (parcours Ventes, Figma 03)", () => {
  it("ses ventes du jour (le serveur filtre), Vendu / Encaissé, vente signalée « Annulée »", async () => {
    const { fake, container } = openV2Sales("seller", { [DAY_SALES]: json(200, sellerDay()) });
    const rows = await rowTexts();

    expect(rows).toEqual([
      expect.stringContaining("V-000142"),
      `V-000141 · 11 h 00Wax Fleur de mariage 3 m · Espèces${money(WAX_3M)}`,
    ]);
    expect(rows[0]).toContain("Annulée");
    const [struck] = within(await list()).getAllByRole("listitem");
    expect(struck?.querySelector(".line-through")).not.toBeNull();

    expect(figures().getByText("Vendu aujourd'hui")).toBeVisible();
    expect(figures().getByText("1 vente")).toBeVisible();
    expect(figures().getByText("Encaissé")).toBeVisible();
    expect(figures().getByText(DEDUCTED)).toBeVisible();
    expect(figures().getAllByText("7 500")).toHaveLength(2);

    // Le vendeur ne choisit pas « Annulées » (gérant) et n'envoie aucun filtre vendeur.
    expect(screen.queryByRole("radio", { name: "Annulées" })).toBeNull();
    expect(fake.calls.some((call) => call.url.includes("seller_id="))).toBe(false);
    expect(screen.getByRole("main").textContent).not.toMatch(/marge|coût|CMP/i);
    expect(await axeViolations(container)).toEqual([]);
  });

  it("jour précédent : la veille est relue ; jour suivant : jamais après aujourd'hui", async () => {
    const yesterday = daySales("2026-11-10");
    const { user, fake } = openV2Sales("seller", {
      [DAY_SALES]: json(200, sellerDay()),
      [yesterday]: json(200, page([])),
    });
    await list();
    await user.click(screen.getByRole("button", { name: PREVIOUS_DAY }));
    expect(await screen.findByText(NO_SALE_THAT_DAY)).toBeVisible();
    expect(screen.getByText("Vendu le 10/11")).toBeVisible();
    expect(screen.getByRole("button", { name: "Enregistrer une vente" })).toBeVisible();

    await user.click(screen.getByRole("button", { name: NEXT_DAY }));
    await list();
    const before = fake.count(DAY_SALES);
    await user.click(screen.getByRole("button", { name: NEXT_DAY }));
    expect(fake.count(DAY_SALES)).toBe(before);
    expect(fake.calls.some((call) => call.url.includes("from=2026-11-12"))).toBe(false);
  });

  it("une ligne ouvre la fiche ; « Nouvelle vente » ouvre l'écran de vente v2", async () => {
    // La fiche relit la vente : sans cette route, l'app se croit hors ligne et relit sans fin.
    const { user, router } = openV2Sales("seller", {
      [DAY_SALES]: json(200, sellerDay()),
      [saleUrl("sale-141")]: json(200, textileSale(141, { seller_id: SELLER_ID })),
    });
    const [, second] = within(await list()).getAllByRole("listitem");
    if (second === undefined) throw new Error("Aucune ligne");
    await user.click(second.querySelector("button") ?? second);
    expect(router.state.location.search).toBe("?id=sale-141");
    await router.navigate(V2_SALES);
    await user.click(await screen.findByRole("button", { name: "Nouvelle vente" }));
    expect(router.state.location.pathname).toBe(
      `${V2_SALES.replace(/\/ventes$/, "")}/vente/nouvelle`,
    );
  });

  it("refus du serveur : message annoncé et « Réessayer » ; hors connexion : phrase claire", async () => {
    const { user, fake } = openV2Sales("seller", {
      [DAY_SALES]: [apiError(500, "INTERNAL", "Panne"), new TypeError("Failed to fetch")],
    });
    const message = await screen.findByText(`${LIST_FAILED} : Panne`);
    const alert = message.closest("[role='alert']");
    if (alert === null) throw new Error("Le message d'erreur n'est pas annoncé (role=alert)");
    await user.click(within(alert as HTMLElement).getByRole("button", { name: "Réessayer" }));
    // L'écran passe « hors connexion » puis se stabilise : on attend l'état final.
    await waitFor(() => {
      expect(screen.getByText(LIST_OFFLINE)).toBeVisible();
    });
    // Plus de relecture sans fin : une fois hors connexion, le nombre de lectures ne bouge plus.
    const settled = fake.count(DAY_SALES);
    expect(settled).toBeGreaterThanOrEqual(2);
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(fake.count(DAY_SALES)).toBe(settled);
  });
});

describe("écran Ventes v2 du gérant", () => {
  it("toute la boutique avec le vendeur de chaque vente ; « Annulées » liste les signalées", async () => {
    const struck = flagged(textileSale(142, { seller_id: SELLER_ID }), SELLER_ID, "Erreur");
    const { user } = openV2Sales("owner", {
      [DAY_SALES]: json(200, page([textileSale(141, { seller_id: OWNER_ID }), struck])),
      [FLAGGED_SALES]: json(200, page([struck], { totals: { count: 0, total: 0, paid: 0 } })),
    });
    expect(await rowTexts()).toEqual([
      expect.stringContaining("Espèces · Issa"),
      expect.stringContaining("Espèces · vous"),
    ]);
    await user.click(screen.getByRole("radio", { name: "Annulées" }));
    const flaggedList = await screen.findByRole("list", { name: FLAGGED_LABEL });
    const rows = within(flaggedList).getAllByRole("listitem");
    expect(rows).toHaveLength(1);
    expect(plain(rows[0]?.textContent ?? "")).toContain("V-000142");
    expect(screen.queryByRole("region", { name: "Chiffres du jour" })).toBeNull();
  });
});
