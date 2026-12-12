/** Faux serveur de l'inventaire v2 (tests seulement) : routes B7 et corps attendus. */
import { screen, within } from "@testing-library/react";
import { json } from "../../../testing/fakeApi";
import { GAROUA, inventory, INVENTORY_ID } from "../../../testing/stock";
import { API, V2_STOCK } from "../stockFixtures";
import type { InventoryPreview, PreviewLine } from "./inventoryApi";
import { CONFIRM_TITLE } from "./inventoryText";

export { INVENTORY_ID };
export const INVENTORY_PATH = `${V2_STOCK}/inventaire`;
export const START = `POST ${API}/inventories`;
export const READ = `GET ${API}/inventories/${INVENTORY_ID}`;
export const PREVIEW = `POST ${API}/inventories/${INVENTORY_ID}/preview`;
export const COUNTS = `PUT ${API}/inventories/${INVENTORY_ID}/counts`;
export const VALIDATE = `POST ${API}/inventories/${INVENTORY_ID}/validate`;
export const ABANDON = `POST ${API}/inventories/${INVENTORY_ID}/abandon`;

/** Inventaire du lieu « Garoua » à la version donnée (lignes inutiles ici). */
export function session(version: number, status = "in_progress") {
  return inventory({ id: INVENTORY_ID, version, status, location_id: GAROUA, lines: [] });
}

export function previewLine(overrides: Partial<PreviewLine> = {}): PreviewLine {
  return {
    article_id: "art-Djampar — Rouge",
    display_name: "Djampar — Rouge",
    stock_unit: "METER",
    theoretical: "200.000",
    counted: "192.000",
    gap: "-8.000",
    changed: true,
    ...overrides,
  };
}

export const ROUGE_LINE = previewLine();
export const KAKI_LINE = previewLine({
  article_id: "art-Popline lourd — Kaki",
  display_name: "Popline lourd — Kaki",
  theoretical: "50.000",
  counted: "35.000",
  gap: "-15.000",
});

export function previewBody(lines: readonly PreviewLine[]): InventoryPreview {
  return {
    inventory_id: INVENTORY_ID,
    number: "INV-000001",
    version: 1,
    location_id: GAROUA,
    location_name: "Garoua",
    counted_count: lines.length,
    changed_count: lines.filter((line) => line.changed).length,
    lines: [...lines],
  };
}

/** Parcours heureux complet : ouverture, aperçu, comptages, validation. */
export function happyRoutes() {
  return {
    [START]: json(201, session(1)),
    [PREVIEW]: json(200, previewBody([ROUGE_LINE, KAKI_LINE])),
    [COUNTS]: json(200, session(2)),
    [VALIDATE]: json(200, session(3, "validated")),
    [ABANDON]: json(200, session(2, "abandoned")),
  };
}

export const countInput = (name: string, unit: "rouleaux" | "mètres") =>
  screen.getByRole("textbox", { name: `${name} : ${unit}` });

/** Texte d'une ligne comptée, sans les unités des champs (« roul. », « m »). */
export function rowLabel(row: HTMLElement): string {
  const text = row.querySelector("div");
  if (text === null) throw new Error("Ligne comptée sans texte");
  return text.textContent.replace(/\s/g, " ");
}

/** L'alerte qui porte ce texte (les toasts et champs ont leurs propres alertes). */
export async function alertWith(text: string | RegExp): Promise<HTMLElement> {
  const found = await screen.findByText(text);
  const alert = found.closest("[role='alert']");
  if (alert === null) throw new Error("Le message n'est pas annoncé (role=alert)");
  return alert as HTMLElement;
}

export const confirmDialog = () => within(screen.getByRole("dialog", { name: CONFIRM_TITLE }));
export const findConfirmDialog = async () =>
  within(await screen.findByRole("dialog", { name: CONFIRM_TITLE }));
