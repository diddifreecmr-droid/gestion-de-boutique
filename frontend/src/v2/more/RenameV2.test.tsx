import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axeViolations } from "../../testing/axe";
import { setClock } from "../../testing/expensesApi";
import { apiError, json, meBody, ROUTES, SHOP_A, type Call } from "../../testing/fakeApi";
import { settings } from "../../testing/shopSettingsApi";
import { NOW, openV2More, SETTINGS_PATCH, SETTINGS_URL, V2_MORE } from "./moreFixtures";

beforeEach(() => {
  window.localStorage.clear();
  setClock(NOW);
});
afterEach(() => {
  vi.useRealTimers();
});

const sent = (calls: readonly Call[], key: string) =>
  calls.filter((call) => `${call.method} ${call.url}` === key).map((call) => call.body);
const ownerMe = (name: string, shopName: string) =>
  meBody({ name, shops: [{ shop_id: SHOP_A, shop_name: shopName, role: "owner" }] });
/** En-tête de la coquille v2 (logo, nom de la boutique, « Compte »). */
const shopHeader = () => {
  const header = screen.getByRole("button", { name: "Mon compte" }).closest("header");
  if (header === null) throw new Error("En-tête de la boutique absent");
  return within(header);
};
const shopSettings = (name: string, version: number) =>
  settings({ header: { ...settings().header, name }, version });

describe("Mon compte v2 — « Modifier mon nom » (15/12/2026)", () => {
  it("gérant : PATCH /me, le nouveau nom s'affiche aussitôt ; Échap ferme sans rien envoyer", async () => {
    const { user, fake, container } = openV2More("owner", `${V2_MORE}/compte`, {
      [ROUTES.renameMe]: json(200, ownerMe("Awa Bello Ngo", "Mode Maroua")),
    });
    const card = within(await screen.findByRole("region", { name: "Mon compte" }));
    await user.click(screen.getByRole("button", { name: "Modifier mon nom" }));
    let dialog = within(await screen.findByRole("dialog", { name: "Modifier mon nom" }));
    expect(dialog.getByLabelText("Nom")).toHaveValue("Awa Bello");
    expect(await axeViolations(container)).toEqual([]);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();

    await user.click(screen.getByRole("button", { name: "Modifier mon nom" }));
    dialog = within(await screen.findByRole("dialog", { name: "Modifier mon nom" }));
    await user.clear(dialog.getByLabelText("Nom"));
    await user.type(dialog.getByLabelText("Nom"), "Awa Bello Ngo{Enter}");
    expect(await screen.findByText("Votre nom est maintenant Awa Bello Ngo.")).toBeVisible();
    expect(card.getByText("Awa Bello Ngo")).toBeVisible();
    expect(sent(fake.calls, ROUTES.renameMe)).toEqual([{ name: "Awa Bello Ngo" }]);
  });

  it("vendeur : « Modifier mon nom » aussi", async () => {
    openV2More("seller", `${V2_MORE}/compte`);
    expect(await screen.findByRole("button", { name: "Modifier mon nom" })).toBeVisible();
  });
});

describe("Boutique v2 — « Modifier le nom de la boutique » (15/12/2026)", () => {
  it("nom déjà pris expliqué, puis enregistré : l'en-tête affiche le nouveau nom", async () => {
    const { user, fake } = openV2More("owner", `${V2_MORE}/reglages/boutique`, {
      [ROUTES.me]: [
        json(200, ownerMe("Awa Bello", "Mode Maroua")),
        json(200, ownerMe("Awa Bello", "Mode Garoua")),
      ],
      [SETTINGS_URL]: json(200, shopSettings("Mode Maroua", 3)),
      [SETTINGS_PATCH]: [
        apiError(409, "DUPLICATE", "x", { constraint: "shop_name_in_account" }),
        json(200, shopSettings("Mode Garoua", 4)),
      ],
    });
    const name = within(await screen.findByRole("region", { name: "Nom de la boutique" }));
    expect(name.getByText("Affiché en haut de l'application et sur les reçus.")).toBeVisible();
    expect(shopHeader().getByText("Mode Maroua")).toBeVisible();
    await user.click(name.getByRole("button", { name: "Modifier le nom de la boutique" }));
    const dialog = within(
      await screen.findByRole("dialog", { name: "Modifier le nom de la boutique" }),
    );
    const field = dialog.getByLabelText("Nom de la boutique");
    await user.clear(field);
    await user.type(field, "Mode Garoua");
    await user.click(dialog.getByRole("button", { name: "Enregistrer le nom" }));
    expect(await dialog.findByText("Une autre de vos boutiques porte déjà ce nom.")).toBeVisible();

    await user.click(dialog.getByRole("button", { name: "Enregistrer le nom" }));
    expect(await screen.findByText("La boutique s'appelle maintenant Mode Garoua.")).toBeVisible();
    expect(name.getByText("Mode Garoua")).toBeVisible();
    expect(shopHeader().getByText("Mode Garoua")).toBeVisible();
    expect(sent(fake.calls, SETTINGS_PATCH)).toEqual([
      { name: "Mode Garoua", version: 3 },
      { name: "Mode Garoua", version: 3 },
    ]);
  });
});
