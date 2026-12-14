import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setClock } from "../../testing/expensesApi";
import { apiError, json, type Call } from "../../testing/fakeApi";
import { money, plain } from "../../testing/renderSale";
import { page } from "../../testing/salesFixtures";
import { OWNER_ID, SELLER_ID } from "../../testing/salesServer";
import { ALREADY_CANCELLED, CANCEL_SALE, CANCEL_TITLE, REASON_LABEL } from "./CancelFlagAction";
import {
  DAY_SALES,
  flagged,
  flagUrl,
  NOW,
  openV2Sales,
  saleUrl,
  textileSale,
  WAX_3M,
} from "./salesPageFixtures";
import { BACK_TO_SALES } from "./SaleSheet";

beforeEach(() => {
  window.localStorage.clear();
  setClock(NOW);
});
afterEach(() => {
  vi.useRealTimers();
});

const mine = () => textileSale(141, { seller_id: SELLER_ID });
const heading = () => screen.findByRole("heading", { level: 1 });

describe("fiche d'une vente v2 et signalement d'annulation (T6)", () => {
  it("le vendeur annule sa vente : confirmation, motif facultatif, « Annulée », liste relue", async () => {
    const sale = mine();
    const after = flagged(sale, SELLER_ID, "Erreur de saisie");
    const { user, fake } = openV2Sales(
      "seller",
      {
        [saleUrl(sale.id)]: json(200, sale),
        [flagUrl(sale.id)]: json(200, after),
        [DAY_SALES]: [
          json(200, page([sale])),
          json(200, page([after], { totals: { count: 0, total: 0, paid: 0 } })),
        ],
      },
      "?id=sale-141",
    );
    expect(plain((await heading()).textContent)).toBe("Vente V-000141 · 11 h 00");
    const articles = within(screen.getByRole("region", { name: "Articles" }));
    expect(articles.getByText("Wax Fleur de mariage")).toBeVisible();
    expect(articles.getByText(`3 m × ${money(2_500)}`)).toBeVisible();
    expect(screen.getByRole("heading", { name: "Paiement · Espèces" })).toBeVisible();
    expect(screen.getAllByText(money(WAX_3M)).length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: CANCEL_SALE }));
    const dialog = within(screen.getByRole("dialog", { name: CANCEL_TITLE }));
    await user.type(dialog.getByLabelText(REASON_LABEL), "Erreur de saisie");
    await user.click(dialog.getByRole("button", { name: CANCEL_SALE }));

    expect(await screen.findByText("Annulée")).toBeVisible();
    expect(
      screen.getByText(
        "Signalée annulée le 11/11/2026 à 11 h 00 par vous — motif : Erreur de saisie",
      ),
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: CANCEL_SALE })).toBeNull();
    const sent = fake.calls.find(
      (call: Call) => call.method === "POST" && call.url.endsWith("/cancel-flag"),
    );
    expect(sent?.body).toEqual({ reason: "Erreur de saisie" });

    await user.click(screen.getByRole("button", { name: BACK_TO_SALES }));
    const rows = within(await screen.findByRole("list", { name: "Ventes du jour" })).getAllByRole(
      "listitem",
    );
    expect(plain(rows[0]?.textContent ?? "")).toContain("Annulée");
    expect(fake.count(DAY_SALES)).toBe(2);
  });

  it("le vendeur ne peut pas annuler la vente d'un autre", async () => {
    const other = textileSale(142, { seller_id: OWNER_ID });
    openV2Sales("seller", { [saleUrl(other.id)]: json(200, other) }, "?id=sale-142");
    await heading();
    expect(screen.queryByRole("button", { name: CANCEL_SALE })).toBeNull();
  });

  it("le gérant lit qui a signalé et pourquoi", async () => {
    const struck = flagged(textileSale(142, { seller_id: SELLER_ID }), SELLER_ID, null);
    openV2Sales("owner", { [saleUrl(struck.id)]: json(200, struck) }, "?id=sale-142");
    expect(
      await screen.findByText("Signalée annulée le 11/11/2026 à 11 h 00 par Issa"),
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: CANCEL_SALE })).toBeNull();
  });

  it("le gérant annule toute vente valide ; sans motif, `reason` part à null", async () => {
    const valid = textileSale(143, { seller_id: SELLER_ID });
    const { user, fake } = openV2Sales(
      "owner",
      {
        [saleUrl(valid.id)]: json(200, valid),
        [flagUrl(valid.id)]: json(200, flagged(valid, OWNER_ID, null)),
      },
      "?id=sale-143",
    );
    await user.click(await screen.findByRole("button", { name: CANCEL_SALE }));
    await user.click(
      within(screen.getByRole("dialog", { name: CANCEL_TITLE })).getByRole("button", {
        name: CANCEL_SALE,
      }),
    );
    expect(
      await screen.findByText("Signalée annulée le 11/11/2026 à 11 h 00 par vous"),
    ).toBeVisible();
    const sent = fake.calls.find(
      (call: Call) => call.method === "POST" && call.url.endsWith("/cancel-flag"),
    );
    expect(sent?.url).toContain("/sales/sale-143/cancel-flag");
    expect(sent?.body).toEqual({ reason: null });
  });

  it("refus du serveur (déjà signalée) : message annoncé, la fiche reste ouverte", async () => {
    const sale = mine();
    const { user } = openV2Sales(
      "seller",
      {
        [saleUrl(sale.id)]: json(200, sale),
        [flagUrl(sale.id)]: apiError(422, "INVALID_STATE_TRANSITION", "Vente déjà signalée"),
      },
      "?id=sale-141",
    );
    await user.click(await screen.findByRole("button", { name: CANCEL_SALE }));
    await user.click(
      within(screen.getByRole("dialog", { name: CANCEL_TITLE })).getByRole("button", {
        name: CANCEL_SALE,
      }),
    );
    const alert = await screen.findByText(ALREADY_CANCELLED);
    expect(alert).toHaveAttribute("role", "alert");
    expect(screen.getByRole("button", { name: CANCEL_SALE })).toBeVisible();
  });
});
