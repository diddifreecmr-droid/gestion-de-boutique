import { screen, within } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { apiError, json, meBody, ROUTES, SHOP_A, type Call } from "../../../testing/fakeApi";
import { renderApp } from "../../../testing/renderApp";
import {
  OWNER_ID,
  preloadSettings,
  route,
  settings,
  settingsRoutes,
  viewPath,
} from "../../../testing/shopSettingsApi";

const PATCH = route("PATCH", "/settings");

beforeAll(preloadSettings);
beforeEach(() => {
  window.localStorage.clear();
});

const me = (shopName: string) =>
  meBody({ user_id: OWNER_ID, shops: [{ shop_id: SHOP_A, shop_name: shopName, role: "owner" }] });
const named = (name: string, version: number) =>
  settings({ header: { ...settings().header, name }, version });
const sent = (calls: readonly Call[]) =>
  calls.filter((call) => `${call.method} ${call.url}` === PATCH).map((call) => call.body);

describe("Réglages de la boutique — nom de la boutique (décision du 15/12/2026)", () => {
  it("vide refusé, nom déjà pris expliqué, puis enregistré et affiché en haut", async () => {
    const { user, fake } = renderApp(viewPath("boutique"), {
      ...settingsRoutes("owner"),
      [ROUTES.me]: [json(200, me("Motos Garoua")), json(200, me("Motos Ngaoundéré"))],
      [PATCH]: [
        apiError(409, "DUPLICATE", "x", { constraint: "shop_name_in_account" }),
        json(200, named("Motos Ngaoundéré", 4)),
      ],
    });
    const header = within(await screen.findByRole("region", { name: "En-tête du reçu" }));
    const field = header.getByLabelText(/^Nom de la boutique/);
    await user.clear(field);
    await user.click(header.getByRole("button", { name: /^Enregistrer/ }));
    expect(header.getByText("Le nom de la boutique est vide")).toBeVisible();
    expect(sent(fake.calls)).toEqual([]);

    await user.type(field, "Motos Ngaoundéré");
    await user.click(header.getByRole("button", { name: /^Enregistrer/ }));
    expect(await header.findByText("Une autre de vos boutiques porte déjà ce nom.")).toBeVisible();
    await user.click(header.getByRole("button", { name: /^Enregistrer/ }));
    expect(await screen.findByText("En-tête du reçu : enregistré.")).toBeVisible();
    expect(await within(screen.getByRole("banner")).findByText("Motos Ngaoundéré")).toBeVisible();
    expect(sent(fake.calls)).toEqual([
      { name: "Motos Ngaoundéré", version: 3 },
      { name: "Motos Ngaoundéré", version: 3 },
    ]);
    expect(fake.count(ROUTES.me)).toBe(2);
  });
});
