import { screen, within } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { apiError, json, type Call } from "../../../testing/fakeApi";
import { renderApp } from "../../../testing/renderApp";
import {
  member,
  preloadSettings,
  route,
  SELLER_ID,
  settingsRoutes,
  viewPath,
} from "../../../testing/shopSettingsApi";
import { SELF_LOCKED } from "./MemberActions";

const PATH = viewPath("membres");
const PATCH = route("PATCH", `/members/${SELLER_ID}`);

beforeAll(preloadSettings);
beforeEach(() => {
  window.localStorage.clear();
});

const rowOf = (name: string) => {
  const list = screen.getByRole("list", { name: "Membres de la boutique" });
  const row = within(list).getByText(name).closest("li");
  if (row === null) throw new Error(`Membre « ${name} » absent`);
  return within(row);
};
const sent = (calls: readonly Call[]) =>
  calls.filter((call) => `${call.method} ${call.url}` === PATCH).map((call) => call.body);

describe("Membres — « Modifier le nom » (décision du 15/12/2026)", () => {
  it("refus de l'API affiché dans la fenêtre, puis nom enregistré dans la liste", async () => {
    const { user, fake } = renderApp(PATH, {
      ...settingsRoutes("owner"),
      [PATCH]: [
        apiError(400, "VALIDATION_ERROR", "nom trop long", { field: "name" }),
        json(200, member({ name: "Moussa Bouba" })),
      ],
    });
    await screen.findByRole("list", { name: "Membres de la boutique" });
    const self = rowOf("Awa Bello").getByRole("button", { name: "Modifier le nom" });
    expect(self).toHaveAttribute("aria-disabled", "true");
    expect(rowOf("Awa Bello").getAllByText(SELF_LOCKED).length).toBeGreaterThan(0);

    await user.click(rowOf("Moussa Hamadou").getByRole("button", { name: "Modifier le nom" }));
    const dialog = within(
      await screen.findByRole("dialog", { name: "Modifier le nom de Moussa Hamadou" }),
    );
    await user.clear(dialog.getByLabelText("Nom"));
    await user.type(dialog.getByLabelText("Nom"), "Moussa Bouba");
    await user.click(dialog.getByRole("button", { name: "Enregistrer le nom" }));
    expect(await dialog.findByText("Saisie refusée (name) : nom trop long.")).toBeVisible();
    await user.click(dialog.getByRole("button", { name: "Enregistrer le nom" }));
    expect(await screen.findByText("Moussa Bouba")).toBeVisible();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(sent(fake.calls)).toEqual([
      { name: "Moussa Bouba", version: 1 },
      { name: "Moussa Bouba", version: 1 },
    ]);
  });
});
