import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiError, json } from "../../../testing/fakeApi";
import { openV2Stock, V2_STOCK } from "../stockFixtures";
import {
  ABANDON,
  alertWith,
  countInput,
  findConfirmDialog,
  happyRoutes,
  INVENTORY_ID,
  INVENTORY_PATH,
  PREVIEW,
  previewBody,
  READ,
  ROUGE_LINE,
  session,
  START,
} from "./inventoryFixtures";
import {
  ABANDON_RESTART,
  CONTINUE_OPEN,
  IN_PROGRESS,
  INVENTORY_INTRO,
  LEAVE_LABEL,
  LEAVE_TITLE,
  validateLabel,
} from "./inventoryText";

beforeEach(() => {
  window.localStorage.clear();
});

const IN_PROGRESS_REPLY = apiError(422, "INVENTORY_IN_PROGRESS", "Inventaire déjà en cours", {
  inventory_id: INVENTORY_ID,
});

async function changeRouge(user: ReturnType<typeof openV2Stock>["user"]) {
  await screen.findByText(INVENTORY_INTRO);
  await user.clear(countInput("Djampar — Rouge", "mètres"));
  await user.type(countInput("Djampar — Rouge", "mètres"), "12");
  await user.click(screen.getByRole("button", { name: validateLabel(1) }));
}

describe("session d'inventaire v2 (B7) : ouverte à la validation, libérée à la sortie", () => {
  it("inventaire déjà en cours : message, puis « Continuer » reprend la session ouverte", async () => {
    const { user, fake } = openV2Stock(
      "owner",
      { ...happyRoutes(), [START]: IN_PROGRESS_REPLY, [READ]: json(200, session(4)) },
      INVENTORY_PATH,
    );
    await changeRouge(user);
    const alert = await alertWith(IN_PROGRESS);
    await user.click(within(alert).getByRole("button", { name: CONTINUE_OPEN }));
    await findConfirmDialog();
    expect(fake.count(READ)).toBe(1);
    expect(fake.count(PREVIEW)).toBe(1);
    expect(fake.count(ABANDON)).toBe(0);
  });

  it("inventaire déjà en cours : « L'abandonner et recommencer » abandonne puis rouvre", async () => {
    const { user, fake } = openV2Stock(
      "owner",
      {
        ...happyRoutes(),
        [START]: [IN_PROGRESS_REPLY, json(201, session(1))],
        [READ]: json(200, session(4)),
      },
      INVENTORY_PATH,
    );
    await changeRouge(user);
    const alert = await alertWith(IN_PROGRESS);
    await user.click(within(alert).getByRole("button", { name: ABANDON_RESTART }));
    await findConfirmDialog();
    const abandoned = fake.calls.find((call) => `${call.method} ${call.url}` === ABANDON);
    expect(abandoned?.body).toEqual({ version: 4 });
    expect(fake.count(START)).toBe(2);
  });

  it("refus du serveur : alerte avec le message ; valider à nouveau réessaie", async () => {
    const { user, fake } = openV2Stock(
      "owner",
      {
        ...happyRoutes(),
        [PREVIEW]: [apiError(500, "INTERNAL", "Panne de l'aperçu"), json(200, previewBody([ROUGE_LINE]))],
      },
      INVENTORY_PATH,
    );
    await changeRouge(user);
    expect(await alertWith("Panne de l'aperçu")).toBeVisible();
    await user.click(screen.getByRole("button", { name: validateLabel(1) }));
    await findConfirmDialog();
    // La session ouverte au premier essai est réutilisée.
    expect(fake.count(START)).toBe(1);
    expect(fake.count(PREVIEW)).toBe(2);
  });

  it("conflit de version (409) : message clair, rien n'est validé", async () => {
    const { user, fake } = openV2Stock(
      "owner",
      { ...happyRoutes(), [PREVIEW]: apiError(409, "VERSION_CONFLICT", "Version périmée") },
      INVENTORY_PATH,
    );
    await changeRouge(user);
    expect(await alertWith(/modifié sur un autre appareil/)).toBeVisible();
    expect(fake.count(`POST /api/v1/shops/${INVENTORY_ID}/validate`)).toBe(0);
  });

  it("quitter avec des changements demande confirmation, puis abandonne la session ouverte", async () => {
    const { user, fake, router } = openV2Stock("owner", happyRoutes(), INVENTORY_PATH);
    await changeRouge(user);
    await user.click((await findConfirmDialog()).getByRole("button", { name: "Revenir corriger" }));
    await user.click(screen.getByRole("button", { name: "Retour" }));
    const leave = within(screen.getByRole("dialog", { name: LEAVE_TITLE }));
    await user.click(leave.getByRole("button", { name: LEAVE_LABEL }));
    expect(router.state.location.pathname).toBe(V2_STOCK);
    await vi.waitFor(() => {
      expect(fake.count(ABANDON)).toBe(1);
    });
    const abandoned = fake.calls.find((call) => `${call.method} ${call.url}` === ABANDON);
    expect(abandoned?.body).toEqual({ version: 1 });
  });

  it("sans changement, ‹ revient directement à la liste, sans session à abandonner", async () => {
    const { user, fake, router } = openV2Stock("owner", happyRoutes(), INVENTORY_PATH);
    await screen.findByText(INVENTORY_INTRO);
    await user.click(screen.getByRole("button", { name: "Retour" }));
    expect(router.state.location.pathname).toBe(V2_STOCK);
    expect(fake.count(START)).toBe(0);
    expect(fake.count(ABANDON)).toBe(0);
  });

  it("vendeur : renvoyé à la liste du stock", async () => {
    const { router } = openV2Stock("seller", {}, INVENTORY_PATH);
    await vi.waitFor(() => {
      expect(router.state.location.pathname).toBe(V2_STOCK);
    });
    expect(screen.queryByText(INVENTORY_INTRO)).toBeNull();
  });
});
