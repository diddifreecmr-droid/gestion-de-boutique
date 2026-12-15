import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { setClock } from "../../testing/expensesApi";
import { json } from "../../testing/fakeApi";
import { member } from "../../testing/shopSettingsApi";
import { LOCATIONS_URL, OWNER, SECOND_STORE, STORE } from "./memberFixtures";
import { MEMBERS_POST, MEMBERS_URL, NOW, openV2More, V2_MORE } from "./moreFixtures";

beforeEach(() => {
  window.localStorage.clear();
  setClock(NOW);
});
afterEach(() => {
  vi.useRealTimers();
});

const AWA = member({ user_id: "01890a5d-ac96-774b-bcce-b302099a8030", name: "Awa", version: 1 });

describe("Ajouter un vendeur v2 — lieu de vente habituel (MEM-01)", () => {
  it("plusieurs points de vente : le lieu est demandé, puis envoyé avec le compte", async () => {
    const { user, fake } = openV2More("owner", `${V2_MORE}/reglages/vendeurs`, {
      [MEMBERS_URL]: [json(200, [OWNER]), json(200, [OWNER, AWA])],
      [LOCATIONS_URL]: json(200, { items: [STORE, SECOND_STORE], read_only: false }),
      [MEMBERS_POST]: json(201, { member: AWA, temporary_pin: "551204", existing_account: false }),
    });
    await screen.findByText("Aucun vendeur pour l'instant.");
    await user.click(screen.getByRole("button", { name: "Ajouter un vendeur" }));
    const form = within(await screen.findByRole("form", { name: "Ajouter un vendeur" }));
    await user.type(form.getByLabelText("Nom"), "Awa");
    await user.type(form.getByLabelText("Numéro de téléphone"), "699112233");
    await user.click(form.getByRole("button", { name: "Créer le compte" }));
    expect(form.getByText("Choisissez son lieu de vente habituel")).toBeVisible();
    expect(fake.count(MEMBERS_POST)).toBe(0);

    await user.click(form.getByRole("radio", { name: "Marché Garoua" }));
    await user.click(form.getByRole("button", { name: "Créer le compte" }));
    expect(await screen.findByRole("region", { name: "Compte créé : Awa" })).toBeVisible();
    const sent = fake.calls.find((call) => `${call.method} ${call.url}` === MEMBERS_POST);
    expect(sent?.body).toEqual({
      name: "Awa",
      phone: "699112233",
      role: "seller",
      default_location_id: "loc-garoua",
    });
  });
});
