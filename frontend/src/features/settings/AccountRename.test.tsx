import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { json, meBody, ROUTES, SHOP_A, tokenBody } from "../../testing/fakeApi";
import { renderApp } from "../../testing/renderApp";

beforeEach(() => {
  window.localStorage.clear();
});

const me = (name: string) =>
  meBody({ name, shops: [{ shop_id: SHOP_A, shop_name: "Motos Garoua", role: "seller" }] });

describe("Mon compte v1 — « Modifier mon nom » (décision du 15/12/2026)", () => {
  it("PATCH /me : le nouveau nom s'affiche sans recharger ; nom vide refusé", async () => {
    const { user, fake } = renderApp(`/s/${SHOP_A}/compte`, {
      [ROUTES.refresh]: json(200, tokenBody("t1")),
      [ROUTES.me]: json(200, me("Awa Bello")),
      [ROUTES.renameMe]: json(200, me("Awa Bello Ngo")),
      [`GET /api/v1/shops/${SHOP_A}/alerts?unread_only=true`]: json(200, {
        items: [],
        next_cursor: null,
        unread_count: 0,
      }),
    });
    await user.click(await screen.findByRole("button", { name: "Modifier mon nom" }));
    const dialog = within(await screen.findByRole("dialog", { name: "Modifier mon nom" }));
    const field = dialog.getByLabelText("Nom");
    await user.clear(field);
    await user.click(dialog.getByRole("button", { name: "Enregistrer mon nom" }));
    expect(dialog.getByText("Le nom est vide")).toBeVisible();
    await user.type(field, "Awa Bello Ngo");
    await user.click(dialog.getByRole("button", { name: "Enregistrer mon nom" }));
    expect(await screen.findByText("Votre nom est enregistré.")).toBeVisible();
    const card = within(screen.getByRole("list", { name: "Compte et application" }));
    expect(card.getByText("Awa Bello Ngo")).toBeVisible();
    const sent = fake.calls.filter((call) => `${call.method} ${call.url}` === ROUTES.renameMe);
    expect(sent.map((call) => call.body)).toEqual([{ name: "Awa Bello Ngo" }]);
  });
});
