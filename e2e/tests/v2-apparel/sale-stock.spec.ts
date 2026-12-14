/**
 * Prêt-à-porter v2 (docs/parcours/pret-a-porter.md), app Prêt-à-porter (`--mode apparel`) :
 * l'employée vend 3 pièces de « Jupe plissée » en espèces avec un « Détail » (« 2 M, 1 L ») ;
 * le détail apparaît sur la ligne repliée et dans la fiche de la vente ; le stock du gérant
 * baisse de 3 pièces (le « Détail » n'y change rien). Thème violet de l'app.
 */
import { expect, test, type SeededShop } from "../../fixtures/seed";
import { blockingViolations } from "../../support/axe";
import { signIn, switchTo, v2, validateSale } from "../../support/v2";
import type { Page } from "@playwright/test";

const ARTICLE = "Jupe plissée";
const DETAIL = "2 M, 1 L";

/** Stock de l'article (« 14 pièces ») lu sur l'écran Stock v2, recherche par nom. */
async function piecesInStock(page: Page, shop: SeededShop): Promise<number> {
  await page.goto(v2(shop, "stock"));
  await page.getByRole("textbox", { name: "Rechercher un article" }).fill("jupe");
  const row = page.getByRole("button", { name: new RegExp(`^${ARTICLE}`) });
  await expect(row).toContainText(/pièce/);
  const found = /(-?\d+)\s*pièces?/.exec((await row.textContent()) ?? "");
  if (found?.[1] === undefined) throw new Error(`Quantité en pièces introuvable pour ${ARTICLE}`);
  return Number(found[1]);
}

test("vente comptant en pièces avec « Détail », puis stock du gérant en pièces", async ({
  page,
  apparelShop,
}) => {
  await signIn(page, apparelShop.ownerPhone, apparelShop.ownerPin);
  const before = await piecesInStock(page, apparelShop);
  expect(await page.evaluate(() => document.documentElement.dataset["appProfile"])).toBe("apparel");

  await switchTo(page, apparelShop.sellerPhone, apparelShop.sellerPin);
  await page.goto(v2(apparelShop, "vente/nouvelle"));
  const search = page.getByRole("dialog", { name: "Ajouter un article" });
  await search.getByRole("textbox", { name: "Nom ou référence de l'article" }).fill("jupe");
  await search.getByRole("button", { name: new RegExp(`^${ARTICLE}`) }).click();
  const card = page.getByRole("region", { name: ARTICLE });
  await expect(card.getByRole("radio", { name: "Prix à la pièce" })).toBeChecked();
  await expect(card.getByRole("radio", { name: "Au mètre" })).toHaveCount(0);
  await card.getByRole("button", { name: "Quantité : plus un" }).click();
  await card.getByRole("button", { name: "Quantité : plus un" }).click();
  await card.getByRole("textbox", { name: "Détail (facultatif)" }).fill(DETAIL);
  expect(await blockingViolations(page)).toEqual([]);
  await card.getByRole("button", { name: "Valider l'article" }).click();
  const lines = page.getByRole("list", { name: "Articles de la vente" });
  await expect(lines).toContainText(/3 pièces × 7\s?500\s?FCFA · 2 M, 1 L/);
  await expect(page.getByRole("radio", { name: "Espèces" })).toBeChecked();
  const receipt = await validateSale(page);
  await page.getByRole("button", { name: "Voir le détail de la vente" }).click();
  await expect(page).toHaveURL(/\/ventes\?id=/);
  await expect(page.getByText(receipt).first()).toBeVisible();
  await expect(page.getByText(`Détail : ${DETAIL}`)).toBeVisible();

  await switchTo(page, apparelShop.ownerPhone, apparelShop.ownerPin);
  expect(await piecesInStock(page, apparelShop)).toBe(before - 3);
  expect(await blockingViolations(page)).toEqual([]);
});
