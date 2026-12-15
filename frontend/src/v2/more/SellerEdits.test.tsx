import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axeViolations } from "../../testing/axe";
import { setClock } from "../../testing/expensesApi";
import { apiError, json, type Call } from "../../testing/fakeApi";
import { member } from "../../testing/shopSettingsApi";
import { ISSA, LOCATIONS_URL, OWNER, SECOND_STORE, STORE } from "./memberFixtures";
import { API, MEMBERS_URL, NOW, openV2More, V2_MORE } from "./moreFixtures";

beforeEach(() => {
  window.localStorage.clear();
  setClock(NOW);
});
afterEach(() => {
  vi.useRealTimers();
});

const PATH = `${V2_MORE}/reglages/vendeurs`;
const PATCH_ISSA = `PATCH ${API}/members/${ISSA.user_id}`;
const sent = (calls: readonly Call[], key: string) =>
  calls.filter((call) => `${call.method} ${call.url}` === key).map((call) => call.body);
const rowsOf = async (label: string) =>
  within(await screen.findByRole("list", { name: label }))
    .getAllByRole("listitem")
    .map((row) => row.textContent);

describe("Vendeurs v2 — nom, rôle, lieu, réactivation (décision du 15/12/2026)", () => {
  it("« Modifier le nom » : vide refusé, conflit affiché dans la fenêtre, puis enregistré", async () => {
    const { user, fake, container } = openV2More("owner", PATH, {
      [MEMBERS_URL]: [
        json(200, [OWNER, ISSA]),
        json(200, [OWNER, { ...ISSA, name: "Issa Bouba" }]),
      ],
      [PATCH_ISSA]: [
        apiError(409, "VERSION_CONFLICT", "x"),
        json(200, { ...ISSA, name: "Issa Bouba" }),
      ],
    });
    await user.click(await screen.findByRole("button", { name: /^Issa/ }));
    const actions = within(screen.getByRole("region", { name: "Actions sur le vendeur Issa" }));
    expect(actions.queryByRole("button", { name: "Changer le lieu habituel" })).toBeNull();
    await user.click(actions.getByRole("button", { name: "Modifier le nom" }));
    const dialog = within(await screen.findByRole("dialog", { name: "Modifier le nom de Issa" }));
    const field = dialog.getByLabelText("Nom");
    expect(field).toHaveFocus();
    expect(field).toHaveValue("Issa");
    expect(await axeViolations(container)).toEqual([]);

    await user.clear(field);
    await user.click(dialog.getByRole("button", { name: "Enregistrer le nom" }));
    expect(dialog.getByText("Le nom est vide")).toBeVisible();
    expect(fake.count(PATCH_ISSA)).toBe(0);

    await user.type(field, "  Issa Bouba ");
    await user.click(dialog.getByRole("button", { name: "Enregistrer le nom" }));
    expect(await dialog.findByText(/modifié cet élément entre-temps/)).toBeVisible();
    await user.click(dialog.getByRole("button", { name: "Enregistrer le nom" }));
    expect(await screen.findByText("Nom enregistré : Issa Bouba.")).toBeVisible();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(sent(fake.calls, PATCH_ISSA)).toEqual([
      { name: "Issa Bouba", version: 4 },
      { name: "Issa Bouba", version: 4 },
    ]);
    expect(await rowsOf("Vendeurs de la boutique")).toEqual(["Issa Bouba+237690000009"]);
  });

  it("« Changer le rôle » : rôles du profil ; un vendeur devenu comptable quitte la liste", async () => {
    const accountant = { ...ISSA, role: "accountant" as const, default_location_id: null };
    const { user, fake } = openV2More("owner", PATH, {
      [MEMBERS_URL]: [json(200, [OWNER, ISSA]), json(200, [OWNER, accountant])],
      [PATCH_ISSA]: json(200, { ...accountant, version: 5 }),
    });
    await user.click(await screen.findByRole("button", { name: /^Issa/ }));
    await user.click(screen.getByRole("button", { name: "Changer le rôle" }));
    const dialog = within(await screen.findByRole("dialog", { name: "Changer le rôle de Issa" }));
    const roles = within(
      dialog.getByRole("radiogroup", { name: "Changer le rôle de Issa — rôle" }),
    );
    expect(roles.getAllByRole("radio").map((radio) => radio.textContent)).toEqual([
      "Propriétaire",
      "Employé",
      "Comptable",
    ]);
    expect(roles.getByRole("radio", { name: "Employé" })).toBeChecked();
    await user.click(roles.getByRole("radio", { name: "Comptable" }));
    await user.click(dialog.getByRole("button", { name: "Enregistrer le rôle" }));
    expect(await screen.findByText("Issa est maintenant : Comptable.")).toBeVisible();
    expect(sent(fake.calls, PATCH_ISSA)).toEqual([
      { role: "accountant", default_location_id: null, version: 4 },
    ]);
    expect(await screen.findByText("Aucun vendeur pour l'instant.")).toBeVisible();
  });

  it("« Changer le lieu habituel » : seulement avec plusieurs points de vente", async () => {
    const { user, fake } = openV2More("owner", PATH, {
      [LOCATIONS_URL]: json(200, { items: [STORE, SECOND_STORE], read_only: false }),
      [MEMBERS_URL]: json(200, [OWNER, ISSA]),
      [PATCH_ISSA]: json(200, { ...ISSA, default_location_id: STORE.id }),
    });
    await user.click(await screen.findByRole("button", { name: /^Issa/ }));
    await user.click(screen.getByRole("button", { name: "Changer le lieu habituel" }));
    const dialog = within(await screen.findByRole("dialog", { name: "Lieu habituel de Issa" }));
    expect(dialog.getByRole("radio", { name: "Marché Garoua" })).toBeChecked();
    await user.click(dialog.getByRole("radio", { name: "Boutique" }));
    await user.click(dialog.getByRole("button", { name: "Enregistrer le lieu" }));
    expect(await screen.findByText("Issa vend maintenant à Boutique.")).toBeVisible();
    expect(sent(fake.calls, PATCH_ISSA)).toEqual([{ default_location_id: STORE.id, version: 4 }]);
  });

  it("« Accès retirés » : la personne retirée retrouve l'accès ; Retour ferme sans rien envoyer", async () => {
    const old = member({ user_id: "u-old", name: "Ancien", phone: "+2376", active: false });
    const reactivate = `PATCH ${API}/members/u-old`;
    const { user, fake } = openV2More("owner", PATH, {
      [MEMBERS_URL]: [
        json(200, [OWNER, ISSA, old]),
        json(200, [OWNER, ISSA, { ...old, active: true }]),
      ],
      [reactivate]: json(200, { ...old, active: true, version: 2 }),
    });
    expect(await rowsOf("Accès retirés")).toEqual(["Ancien+2376"]);
    expect(await rowsOf("Vendeurs de la boutique")).toEqual(["Issa+237690000009"]);

    await user.click(screen.getByRole("button", { name: /^Issa/ }));
    await user.click(screen.getByRole("button", { name: "Modifier le nom" }));
    const dialog = within(await screen.findByRole("dialog", { name: "Modifier le nom de Issa" }));
    await user.click(dialog.getByRole("button", { name: "Retour" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(fake.count(PATCH_ISSA)).toBe(0);

    await user.click(screen.getByRole("button", { name: /^Ancien/ }));
    const actions = within(screen.getByRole("region", { name: "Actions sur le vendeur Ancien" }));
    expect(actions.getAllByRole("button").map((button) => button.textContent)).toEqual([
      "Réactiver l'accès",
    ]);
    await user.click(actions.getByRole("button", { name: "Réactiver l'accès" }));
    expect(await screen.findByText("Ancien a de nouveau accès à la boutique.")).toBeVisible();
    expect(sent(fake.calls, reactivate)).toEqual([{ active: true, version: 1 }]);
    expect(await rowsOf("Vendeurs de la boutique")).toEqual(["Issa+237690000009", "Ancien+2376"]);
    expect(screen.queryByRole("list", { name: "Accès retirés" })).toBeNull();
  });
});
