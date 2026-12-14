/**
 * Q1-1 — Vente comptant v2 (docs/parcours/nouvelle-vente.md) : l'employée vend 3 m de Satin noir
 * en espèces ; « Voir le détail de la vente » ouvre sa fiche ; la vente apparaît dans Ventes
 * (jour) et sur son accueil.
 */
import { expect, test } from "../../fixtures/seed";
import { blockingViolations } from "../../support/axe";
import { addFabricLine, signIn, v2, validateSale } from "../../support/v2";

test("vente comptant : Nouvelle vente → recherche → Espèces → Ventes et accueil", async ({
  page,
  textileShop,
}) => {
  await signIn(page, textileShop.sellerPhone, textileShop.sellerPin);
  await page.goto(v2(textileShop));
  await page.getByRole("region", { name: "Ma journée" }).getByRole("button", { name: "Nouvelle vente" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Nouvelle vente" })).toBeVisible();

  await addFabricLine(page, "satin", "Satin — Noir", "3");
  await expect(page.getByRole("radio", { name: "Espèces" })).toBeChecked();
  expect(await blockingViolations(page)).toEqual([]);
  const receipt = await validateSale(page);
  await expect(page.getByRole("button", { name: "Retour à l'accueil" })).toBeVisible();
  await page.getByRole("button", { name: "Voir le détail de la vente" }).click();
  await expect(page).toHaveURL(/\/ventes\?id=/);
  await expect(page.getByText(receipt).first()).toBeVisible();

  await page.goto(v2(textileShop, "ventes"));
  const sales = page.getByRole("list", { name: "Ventes du jour" });
  await expect(sales.getByRole("button", { name: new RegExp(`^${receipt} .*Satin — Noir 3 m · Espèces 3 000 FCFA`) })).toBeVisible();
  expect(await blockingViolations(page)).toEqual([]);

  await page.getByRole("link", { name: "Accueil" }).click();
  const recent = page.getByRole("list", { name: "Mes dernières ventes" });
  await expect(recent.getByRole("button", { name: new RegExp(`^${receipt} `) })).toBeVisible();
  expect(await blockingViolations(page)).toEqual([]);
});
