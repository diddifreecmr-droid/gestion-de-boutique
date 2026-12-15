/**
 * Décision du 2026-12-15 (docs/parcours/plus.md, Réglages) : le gérant renomme un vendeur, puis
 * la boutique ; le nouveau nom de la boutique s'affiche en haut sans recharger la page. Les
 * noms amorcés (vendeur, boutique) sont rétablis à la fin. Téléphone seulement : les deux
 * projets partagent la même boutique, deux renommages simultanés se gêneraient (conflit de
 * version).
 */
import type { Page } from "@playwright/test";
import { expect, test } from "../../fixtures/seed";
import { blockingViolations } from "../../support/axe";
import { MOBILE_ONLY } from "../../support/env";
import { signIn, unique, v2 } from "../../support/v2";

/** En-tête de la coquille v2 : logo, nom de la boutique, « Compte ». */
function shopHeader(page: Page) {
  return page.locator("header").filter({ has: page.getByRole("button", { name: "Mon compte" }) });
}

async function renameShop(page: Page, name: string): Promise<void> {
  await page.getByRole("button", { name: "Modifier le nom de la boutique" }).click();
  const dialog = page.getByRole("dialog", { name: "Modifier le nom de la boutique" });
  await dialog.getByRole("textbox", { name: "Nom de la boutique" }).fill(name);
  await dialog.getByRole("button", { name: "Enregistrer le nom" }).click();
  await expect(page.getByRole("status").filter({ hasText: `s'appelle maintenant ${name}` })).toBeVisible();
  await expect(shopHeader(page)).toContainText(name);
}

/** Vendeurs → vendeur touché → « Modifier le nom » ; la liste affiche le nouveau nom. */
async function renameSeller(page: Page, from: string, to: string): Promise<void> {
  const sellers = page.getByRole("list", { name: "Vendeurs de la boutique" });
  await sellers.getByRole("button", { name: new RegExp(`^${from}`) }).click();
  await page.getByRole("button", { name: "Modifier le nom" }).click();
  const dialog = page.getByRole("dialog", { name: `Modifier le nom de ${from}` });
  await dialog.getByRole("textbox", { name: "Nom" }).fill(to);
  expect(await blockingViolations(page)).toEqual([]);
  await dialog.getByRole("button", { name: "Enregistrer le nom" }).click();
  await expect(page.getByRole("status").filter({ hasText: `Nom enregistré : ${to}.` })).toBeVisible();
  await expect(sellers.getByRole("button", { name: new RegExp(`^${to}`) })).toBeVisible();
}

test(`renommer un vendeur puis la boutique ${MOBILE_ONLY}`, async ({ page, textileShop }, info) => {
  const tag = unique(info);
  await signIn(page, textileShop.ownerPhone, textileShop.ownerPin);
  await page.goto(v2(textileShop, "plus/reglages/vendeurs"));
  const seller = textileShop.sellerName;
  await renameSeller(page, seller, `Vendeuse ${tag}`);
  await renameSeller(page, `Vendeuse ${tag}`, seller);

  await page.goto(v2(textileShop, "plus/reglages/boutique"));
  const card = page.getByRole("region", { name: "Nom de la boutique" });
  const original = (await card.locator("strong").textContent())?.trim() ?? "";
  expect(original).not.toBe("");
  await expect(shopHeader(page)).toContainText(original);
  await renameShop(page, `Tissus ${tag}`);
  await renameShop(page, original);
});
