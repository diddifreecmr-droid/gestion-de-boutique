import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axeViolations } from "../../testing/axe";
import { setClock } from "../../testing/expensesApi";
import { json } from "../../testing/fakeApi";
import { member, settings } from "../../testing/shopSettingsApi";
import { ISSA, OWNER } from "./memberFixtures";
import {
  API,
  MEMBERS_POST,
  MEMBERS_URL,
  NOW,
  openV2More,
  SETTINGS_URL,
  V2_MORE,
} from "./moreFixtures";

beforeEach(() => {
  window.localStorage.clear();
  setClock(NOW);
});
afterEach(() => {
  vi.useRealTimers();
});

const PATH = `${V2_MORE}/reglages/vendeurs`;
const BRICE = member({
  user_id: "01890a5d-ac96-774b-bcce-b302099a8020",
  name: "Brice Tchoua",
  phone: "677889900",
  version: 1,
});
const sellers = async () =>
  within(await screen.findByRole("list", { name: "Vendeurs de la boutique" }))
    .getAllByRole("listitem")
    .map((row) => row.textContent);

describe("Vendeurs v2 (parcours Plus, P7, P8, P8 bis)", () => {
  it("liste des vendeurs actifs ; ajouter un vendeur affiche le code provisoire une seule fois", async () => {
    const { user, fake, container } = openV2More("owner", PATH, {
      [MEMBERS_URL]: [
        json(200, [OWNER, ISSA, member({ user_id: "u-old", name: "Ancien", active: false })]),
        json(200, [OWNER, ISSA, BRICE]),
      ],
      [MEMBERS_POST]: json(201, {
        member: BRICE,
        temporary_pin: "418273",
        existing_account: false,
      }),
    });
    expect(await screen.findByRole("heading", { name: "Vendeurs" })).toBeVisible();
    expect(await sellers()).toEqual(["Issa+237690000009"]);
    expect(await axeViolations(container)).toEqual([]);

    await user.click(screen.getByRole("button", { name: "Ajouter un vendeur" }));
    const form = within(await screen.findByRole("form", { name: "Ajouter un vendeur" }));
    expect(form.queryByLabelText(/Code secret/)).toBeNull();
    await user.type(form.getByLabelText("Nom"), "Brice Tchoua");
    await user.type(form.getByLabelText("Numéro de téléphone"), "677889900");
    await user.click(form.getByRole("button", { name: "Créer le compte" }));

    const sent = fake.calls.find((call) => `${call.method} ${call.url}` === MEMBERS_POST);
    // Un seul point de vente : il devient son lieu de vente habituel, sans question.
    expect(sent?.body).toEqual({
      name: "Brice Tchoua",
      phone: "677889900",
      role: "seller",
      default_location_id: "loc-maroua",
    });
    const code = within(await screen.findByRole("region", { name: "Compte créé : Brice Tchoua" }));
    expect(code.getByText("418273")).toBeVisible();
    expect(
      code.getByText(
        "Il se connecte avec 677889900 et le code provisoire ci-dessous, puis choisit le sien.",
      ),
    ).toBeVisible();
    expect(await sellers()).toEqual(["Issa+237690000009", "Brice Tchoua677889900"]);
    await user.click(code.getByRole("button", { name: "J'ai noté le code" }));
    expect(screen.queryByText("418273")).toBeNull();
  });

  it("toucher un vendeur : « Nouveau code » (code affiché une fois) et « Retirer » (confirmé)", async () => {
    const resetUrl = `POST ${API}/members/${ISSA.user_id}/reset-pin`;
    const patchUrl = `PATCH ${API}/members/${ISSA.user_id}`;
    const { user, fake } = openV2More("owner", PATH, {
      [MEMBERS_URL]: [json(200, [OWNER, ISSA]), json(200, [OWNER])],
      [resetUrl]: json(200, { temporary_pin: "902615" }),
      [patchUrl]: json(200, { ...ISSA, active: false, version: 5 }),
    });
    await user.click(await screen.findByRole("button", { name: /^Issa/ }));
    const actions = within(screen.getByRole("region", { name: "Actions sur le vendeur Issa" }));
    await user.click(actions.getByRole("button", { name: "Nouveau code" }));
    let dialog = await screen.findByRole("dialog", { name: "Nouveau code pour Issa ?" });
    await user.click(within(dialog).getByRole("button", { name: "Nouveau code" }));
    const code = within(await screen.findByRole("region", { name: "Nouveau code pour Issa" }));
    expect(code.getByText("902615")).toBeVisible();
    expect(fake.count(resetUrl)).toBe(1);

    await user.click(screen.getByRole("button", { name: /^Issa/ }));
    await user.click(screen.getByRole("button", { name: "Retirer" }));
    dialog = await screen.findByRole("dialog", { name: "Retirer Issa ?" });
    await user.click(within(dialog).getByRole("button", { name: "Retirer" }));
    expect(await screen.findByText("Issa n'a plus accès à la boutique.")).toBeVisible();
    const patch = fake.calls.find((call) => `${call.method} ${call.url}` === patchUrl);
    expect(patch?.body).toEqual({ active: false, version: 4 });
    expect(await screen.findByText("Aucun vendeur pour l'instant.")).toBeVisible();
  });
});

describe("Boutique v2 (P9)", () => {
  it("nom de la boutique et section Logo des réglages existants", async () => {
    openV2More("owner", `${V2_MORE}/reglages/boutique`, {
      [SETTINGS_URL]: json(
        200,
        settings({ header: { ...settings().header, name: "Mode Maroua" } }),
      ),
    });
    const name = within(await screen.findByRole("region", { name: "Nom de la boutique" }));
    expect(name.getByText("Mode Maroua")).toBeVisible();
    expect(screen.getByRole("heading", { name: "Logo de la boutique" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Envoyer le logo" })).toBeVisible();
  });
});
