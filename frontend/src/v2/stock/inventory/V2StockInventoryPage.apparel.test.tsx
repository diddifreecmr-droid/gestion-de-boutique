import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { MINUS } from "../../../shared/format";
import { json } from "../../../testing/fakeApi";
import { plain } from "../../../testing/renderSale";
import { openApparelStock } from "../../../testing/apparelStock";
import {
  COUNTS,
  findConfirmDialog,
  happyRoutes,
  INVENTORY_PATH,
  PREVIEW,
  previewBody,
  previewLine,
  rowLabel,
} from "./inventoryFixtures";
import {
  CHANGED_LIST,
  CONFIRM_LABEL,
  recordedInventoryText,
  validateLabel,
} from "./inventoryText";
import { inventoryVocab } from "./inventoryVocab";
import { V2_PROFILES } from "../../profile/v2Profile";

beforeEach(() => {
  window.localStorage.clear();
});

const VOCAB = inventoryVocab(V2_PROFILES.apparel);
const ROUGE = previewLine({
  article_id: "art-Jupe plissée — Rouge",
  display_name: "Jupe plissée — Rouge",
  stock_unit: "PIECE",
  theoretical: "92.000",
  counted: "84.000",
  gap: "-8.000",
});
const pieces = (name: string) => screen.getByRole("textbox", { name: `${name} : pièces` });

function openInventory() {
  return openApparelStock(
    "owner",
    { ...happyRoutes(), [PREVIEW]: json(200, previewBody([ROUGE])) },
    INVENTORY_PATH,
  );
}

describe("inventaire v2 Prêt-à-porter (pret-a-porter.md « Inventaire » ; Figma S5)", () => {
  it("articles → références, un seul champ en pièces, écart en pièces ; aperçu et comptage envoyés", async () => {
    const { user, fake } = openInventory();
    expect(await screen.findByText(VOCAB.intro)).toBeVisible();
    const jupe = within(screen.getByRole("list", { name: VOCAB.listLabel("Jupe plissée") }));
    expect(jupe.getAllByRole("listitem").map(rowLabel)).toEqual([
      "JauneStock : 60 pièces",
      "RougeStock : 92 pièces",
      "VertStock : 36 pièces",
    ]);
    expect(screen.queryByRole("textbox", { name: /rouleaux|mètres/ })).toBeNull();
    expect(pieces("Jupe plissée — Rouge")).toHaveValue("92");

    await user.clear(pieces("Jupe plissée — Rouge"));
    await user.type(pieces("Jupe plissée — Rouge"), "84");
    const rouge = pieces("Jupe plissée — Rouge").closest("li");
    if (rouge === null) throw new Error("Ligne comptée introuvable");
    expect(rowLabel(rouge)).toBe(`RougeStock : 92 piècesÉcart : ${MINUS}8 pièces`);
    await user.type(pieces("Pantalon chino — Kaki"), ",5");
    expect(await screen.findByText(/nombre entier/)).toBeVisible();
    await user.clear(pieces("Pantalon chino — Kaki"));
    await user.type(pieces("Pantalon chino — Kaki"), "32");

    await user.type(screen.getByLabelText(VOCAB.searchLabel), "zzz");
    expect(screen.getByText(VOCAB.noMatch("zzz"))).toBeVisible();
    await user.clear(screen.getByLabelText(VOCAB.searchLabel));

    await user.click(screen.getByRole("button", { name: validateLabel(1) }));
    const dialog = await findConfirmDialog();
    expect(fake.calls.find((call) => `${call.method} ${call.url}` === PREVIEW)?.body).toEqual({
      counts: [{ article_id: "art-Jupe plissée — Rouge", quantity: "84" }],
    });
    expect(
      within(dialog.getByRole("list", { name: CHANGED_LIST }))
        .getAllByRole("listitem")
        .map((item) => plain(item.textContent)),
    ).toEqual([`Jupe plissée — Rouge92 pièces → 84 piècesÉcart : ${MINUS}8 pièces`]);
    await user.click(dialog.getByRole("button", { name: CONFIRM_LABEL }));
    expect(await screen.findByText(recordedInventoryText(1))).toBeVisible();
    expect(fake.calls.find((call) => `${call.method} ${call.url}` === COUNTS)?.body).toEqual({
      version: 1,
      counts: [{ article_id: "art-Jupe plissée — Rouge", counted: "84" }],
    });
  });
});
