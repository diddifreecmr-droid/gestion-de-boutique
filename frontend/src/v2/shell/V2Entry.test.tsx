import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  json,
  meBody,
  NO_SESSION,
  ROUTES,
  SHOP_A,
  SHOP_B,
  tokenBody,
  type Reply,
} from "../../testing/fakeApi";
import { renderApp } from "../../testing/renderApp";

function signedIn(me = meBody()): Record<string, Reply | Reply[]> {
  return { [ROUTES.refresh]: json(200, tokenBody("t1")), [ROUTES.me]: json(200, me) };
}

describe("adresse courte /v2", () => {
  it("non connecté : connexion « nouvelle interface », retour sur /v2 gardé", async () => {
    const { router } = renderApp("/v2", { [ROUTES.refresh]: NO_SESSION() });
    expect(
      await screen.findByRole("heading", { name: "Connexion — nouvelle interface" }),
    ).toBeVisible();
    expect(router.state.location.pathname).toBe("/connexion");
    expect(router.state.location.state).toEqual({ from: "/v2" });
  });

  it("la connexion habituelle reste inchangée", async () => {
    renderApp("/", { [ROUTES.refresh]: NO_SESSION() });
    expect(await screen.findByRole("heading", { name: "Connexion" })).toBeVisible();
  });

  it("connecté, une boutique : ouvre directement sa v2", async () => {
    const { router, unmount } = renderApp("/v2", signedIn());
    await waitFor(() => {
      expect(router.state.location.pathname).toBe(`/v2/s/${SHOP_A}`);
    });
    unmount();
  });

  it("plusieurs boutiques : liste, puis la boutique choisie s'ouvre en v2", async () => {
    const shops = [
      { shop_id: SHOP_A, shop_name: "Motos Garoua", role: "owner" },
      { shop_id: SHOP_B, shop_name: "Motos Ngaoundéré", role: "accountant" },
    ];
    const { router, user, unmount } = renderApp("/v2", signedIn(meBody({ shops })));
    expect(await screen.findByRole("heading", { name: "Choisir une boutique" })).toBeVisible();
    expect(router.state.location.pathname).toBe("/v2/boutiques");
    await user.click(screen.getByRole("button", { name: /Motos Ngaoundéré/ }));
    expect(router.state.location.pathname).toBe(`/v2/s/${SHOP_B}`);
    unmount();
  });
});
