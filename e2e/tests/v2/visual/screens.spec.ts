/**
 * Q2 — captures des écrans v2 pour la revue visuelle contre Figma (docs/specs/textile-v2-review.md).
 * Aucune comparaison automatique : les images vont dans test-results/ (ignoré par git).
 * Fenêtre agrandie à la hauteur de la page : la barre du bas (fixe) reste en bas de l'image.
 */
import type { Page, TestInfo } from "@playwright/test";
import { expect, test } from "../../../fixtures/seed";
import { signIn, v2 } from "../../../support/v2";

const OWNER_SCREENS = ["", "ventes", "stock", "creances", "plus", "tableau-de-bord"];
const SELLER_SCREENS = ["", "ventes", "stock", "creances", "plus"];

async function capture(page: Page, info: TestInfo, name: string): Promise<void> {
  const width = page.viewportSize()?.width ?? 360;
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.setViewportSize({ width, height: Math.max(800, height) });
  await page.screenshot({ path: info.outputPath(`visual/${info.project.name}/${name}.png`) });
  await page.setViewportSize({ width, height: 800 });
}

for (const role of ["owner", "seller"] as const) {
  test(`captures v2 (${role})`, async ({ page, textileShop }, info) => {
    test.setTimeout(120_000);
    const phone = role === "owner" ? textileShop.ownerPhone : textileShop.sellerPhone;
    const pin = role === "owner" ? textileShop.ownerPin : textileShop.sellerPin;
    await signIn(page, phone, pin);
    for (const segment of role === "owner" ? OWNER_SCREENS : SELLER_SCREENS) {
      await page.goto(v2(textileShop, segment));
      await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
      await page.waitForLoadState("networkidle");
      await capture(page, info, `${role}-${segment === "" ? "accueil" : segment}`);
    }
    await page.goto(v2(textileShop, "vente/nouvelle"));
    await page.getByRole("textbox", { name: "Nom ou référence de l'article" }).fill("satin");
    await page.waitForLoadState("networkidle");
    await capture(page, info, `${role}-vente-recherche`);
    await page.getByRole("dialog", { name: "Ajouter un article" }).getByRole("button", { name: /^Satin — Noir/ }).click();
    await capture(page, info, `${role}-vente-article`);
    await page.getByRole("textbox", { name: "Longueur" }).fill("3");
    await capture(page, info, `${role}-vente-calcul`);
    await page.getByRole("button", { name: "Valider l'article" }).click();
    await capture(page, info, `${role}-vente-ligne`);
  });
}
