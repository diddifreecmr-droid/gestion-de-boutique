/**
 * Gestes de l'écran Stock v2 de l'app Motos : choisir le lieu, chercher un modèle, lire sa
 * quantité (« 4 motos », « Rupture » = 0).
 */
import { expect, type Page } from "@playwright/test";
import type { SeededShop } from "../fixtures/seed";
import { v2 } from "./v2";

/** Motos en stock de `model` au lieu `place` (« Garoua », « Ngaoundéré », « Tous »). */
export async function motosAt(
  page: Page,
  shop: SeededShop,
  place: string,
  model: string,
  query: string,
): Promise<number> {
  await page.goto(v2(shop, "stock"));
  const places = page.getByRole("radiogroup", { name: "Lieu du stock" });
  await places.getByRole("radio", { name: place, exact: true }).click();
  await expect(places.getByRole("radio", { name: place, exact: true })).toBeChecked();
  await page.getByRole("textbox", { name: "Rechercher un modèle" }).fill(query);
  const row = page.getByRole("button", { name: new RegExp(`^${model}`) });
  await expect(row).toContainText(/motos?|Rupture/);
  // Nom et pastille se suivent dans le texte (« Haojue HJ125-85 motos ») : lire après le nom.
  const text = ((await row.textContent()) ?? "").slice(model.length);
  if (text.includes("Rupture")) return 0;
  const found = /(-?\d+)\s*motos?/.exec(text);
  if (found?.[1] === undefined) throw new Error(`Quantité en motos introuvable pour ${model}`);
  return Number(found[1]);
}
