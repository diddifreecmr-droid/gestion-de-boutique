import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { MINUS } from "../../../shared/format";
import { axeViolations } from "../../../testing/axe";
import { json } from "../../../testing/fakeApi";
import { plain } from "../../../testing/renderSale";
import { GAROUA } from "../../../testing/stock";
import { matrix, openV2Stock, ROWS, STOCK, V2_STOCK, type TextileRow } from "../stockFixtures";
import {
  ABANDON,
  confirmDialog,
  countInput,
  COUNTS,
  findConfirmDialog,
  happyRoutes,
  INVENTORY_PATH,
  PREVIEW,
  rowLabel,
  START,
  VALIDATE,
} from "./inventoryFixtures";
import {
  CHANGED_LIST,
  CONFIRM_LABEL,
  countListLabel,
  INVENTORY_INTRO,
  NO_CHANGE,
  recordedInventoryText,
  validateLabel,
} from "./inventoryText";

beforeEach(() => {
  window.localStorage.clear();
});

const validateButton = (changes: number) =>
  screen.getByRole("button", { name: validateLabel(changes) });

/** Matrice après l'inventaire : Rouge 192 m, Kaki 35 m. */
const AFTER: TextileRow[] = ROWS.map((row) => {
  if (row.name === "Djampar — Rouge")
    return { ...row, total: "192.000", rolls: { count: 6, rest: "12.000" } };
  if (row.name === "Popline lourd — Kaki")
    return { ...row, total: "35.000", rolls: { count: 1, rest: "5.000" } };
  return row;
});

function openInventory(extra: Record<string, Response | Response[]> = {}) {
  return openV2Stock("owner", { ...happyRoutes(), ...extra }, INVENTORY_PATH);
}

describe("« Faire l'inventaire » v2 (parcours Stock, étape 5 ; Figma S5)", () => {
  it("tous les articles par tissu, quantités pré-remplies en rouleaux + mètres ; bouton inactif sans changement", async () => {
    const { container } = openInventory();
    expect(await screen.findByText(INVENTORY_INTRO)).toBeVisible();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Inventaire");
    const djampar = within(screen.getByRole("list", { name: countListLabel("Djampar") }));
    expect(djampar.getAllByRole("listitem").map(rowLabel)).toEqual([
      "JauneStock : 5 rouleaux",
      "RougeStock : 6 rouleaux + 20 m",
    ]);
    expect(countInput("Djampar — Rouge", "rouleaux")).toHaveValue("6");
    expect(countInput("Djampar — Rouge", "mètres")).toHaveValue("20");
    // Rupture : la longueur du rouleau vient de l'autre couleur du tissu (0 rouleau + 0 m).
    expect(countInput("Popline lourd — Bleu ciel", "rouleaux")).toHaveValue("0");
    expect(
      within(screen.getByRole("list", { name: countListLabel("Popline lourd") }))
        .getAllByRole("listitem")
        .map(rowLabel),
    ).toEqual(["Bleu cielStock : Rupture", "KakiStock : 1 rouleau + 20 m"]);
    // Tissu au mètre : pas de champ rouleaux.
    expect(screen.queryByRole("textbox", { name: "Bazin riche : rouleaux" })).toBeNull();
    expect(countInput("Bazin riche", "mètres")).toHaveValue("12");
    const button = validateButton(0);
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByText(NO_CHANGE)).toBeInTheDocument();
    expect(await axeViolations(container)).toEqual([]);
  });

  it("une ligne modifiée est mise en évidence avec son écart ; la recherche cible un tissu", async () => {
    const { user } = openInventory();
    await screen.findByText(INVENTORY_INTRO);
    const metres = countInput("Djampar — Rouge", "mètres");
    await user.clear(metres);
    await user.type(metres, "12");
    const row = metres.closest("li");
    if (row === null) throw new Error("Ligne absente");
    expect(rowLabel(row)).toBe(`RougeStock : 6 rouleaux + 20 mÉcart : ${MINUS}8 m`);
    expect(screen.getByText("1 changement")).toBeVisible();
    expect(validateButton(1)).not.toHaveAttribute("aria-disabled");

    await user.clear(countInput("Djampar — Jaune", "rouleaux"));
    await user.type(countInput("Djampar — Jaune", "rouleaux"), "5,5");
    expect(screen.getByText("Les rouleaux se comptent en nombre entier")).toHaveAttribute(
      "role",
      "alert",
    );
    expect(validateButton(1)).toHaveAttribute("aria-disabled", "true");
    await user.clear(countInput("Djampar — Jaune", "rouleaux"));
    await user.type(countInput("Djampar — Jaune", "rouleaux"), "5");

    await user.type(screen.getByLabelText("Rechercher un tissu"), "kaki");
    expect(screen.queryByRole("list", { name: countListLabel("Djampar") })).toBeNull();
    expect(countInput("Popline lourd — Kaki", "mètres")).toBeVisible();
    // Le changement sur Rouge est conservé même hors de la recherche.
    expect(validateButton(1)).toBeVisible();
  });

  it("valider → aperçu du serveur (5 bis) → confirmer : comptages + validation, puis la liste avec le bandeau (5 ter)", async () => {
    const { user, fake, router } = openInventory({
      [STOCK]: [json(200, matrix("owner")), json(200, matrix("owner", AFTER))],
    });
    await screen.findByText(INVENTORY_INTRO);
    await user.clear(countInput("Djampar — Rouge", "mètres"));
    await user.type(countInput("Djampar — Rouge", "mètres"), "12");
    await user.clear(countInput("Popline lourd — Kaki", "mètres"));
    await user.type(countInput("Popline lourd — Kaki", "mètres"), "5");
    await user.click(validateButton(2));

    const dialog = await findConfirmDialog();
    const started = fake.calls.find((call) => `${call.method} ${call.url}` === START)?.body as
      | { id: unknown; location_id: unknown }
      | undefined;
    expect(typeof started?.id).toBe("string");
    expect(started?.location_id).toBe(GAROUA);
    const previewed = fake.calls.find((call) => `${call.method} ${call.url}` === PREVIEW);
    expect(previewed?.body).toEqual({
      counts: [
        { article_id: "art-Djampar — Rouge", quantity: "192" },
        { article_id: "art-Popline lourd — Kaki", quantity: "35" },
      ],
    });
    expect(dialog.getByText("2 articles modifiés :")).toBeVisible();
    expect(
      within(dialog.getByRole("list", { name: CHANGED_LIST }))
        .getAllByRole("listitem")
        .map((item) => plain(item.textContent)),
    ).toEqual([
      `Djampar — Rouge6 rouleaux + 20 m → 6 rouleaux + 12 mÉcart : ${MINUS}8 m`,
      `Popline lourd — Kaki1 rouleau + 20 m → 1 rouleau + 5 mÉcart : ${MINUS}15 m`,
    ]);

    await user.click(dialog.getByRole("button", { name: CONFIRM_LABEL }));
    const status = await screen.findByText(recordedInventoryText(2));
    expect(status.closest("[role='status']")).toHaveTextContent(
      "Djampar — Rouge, Popline lourd — Kaki.",
    );
    expect(router.state.location.pathname).toBe(V2_STOCK);
    const counts = fake.calls.find((call) => `${call.method} ${call.url}` === COUNTS);
    expect(counts?.body).toEqual({
      version: 1,
      counts: [
        { article_id: "art-Djampar — Rouge", counted: "192" },
        { article_id: "art-Popline lourd — Kaki", counted: "35" },
      ],
    });
    const validated = fake.calls.find((call) => `${call.method} ${call.url}` === VALIDATE);
    expect(validated?.body).toEqual({
      version: 2,
      global_reason: "Inventaire",
      uncounted_as_theoretical: true,
    });
    expect(fake.count(ABANDON)).toBe(0);
    // Les quantités corrigées s'affichent tout de suite.
    const rouge = within(await screen.findByRole("list", { name: "Couleurs du tissu Djampar" }));
    expect(rouge.getByRole("button", { name: /^Rouge/ })).toHaveTextContent("6 rouleaux + 12 m");
  });

  it("« Revenir corriger » ferme l'aperçu sans rien écrire", async () => {
    const { user, fake } = openInventory();
    await screen.findByText(INVENTORY_INTRO);
    await user.clear(countInput("Djampar — Rouge", "mètres"));
    await user.type(countInput("Djampar — Rouge", "mètres"), "12");
    await user.click(validateButton(1));
    await user.click((await findConfirmDialog()).getByRole("button", { name: "Revenir corriger" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(fake.count(COUNTS)).toBe(0);
    expect(fake.count(VALIDATE)).toBe(0);
    expect(() => confirmDialog()).toThrow();
  });
});
