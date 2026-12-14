/**
 * Motos v2 (docs/parcours/motos.md), app Motos (`--mode motos`) : le vendeur vend **une** moto
 * « Haojue HJ125-8 » en espèces avec couleur et n° de châssis, à un prix libre sous le prix de
 * base (aucune demande de prix) ; la ligne et la fiche montrent couleur et châssis ; le gérant
 * retrouve la vente par son châssis et voit Garoua baisser d'une moto. Thème bleu de l'app.
 */
import { expect, test } from "../../fixtures/seed";
import { blockingViolations } from "../../support/axe";
import { signIn, switchTo, v2, validateSale } from "../../support/v2";
import { motosAt } from "../../support/motos";

const MODEL = "Haojue HJ125-8";

test("vente comptant d'une moto : couleur, châssis, prix libre ; recherche par châssis", async ({
  page,
  motosShop,
}) => {
  const chassis = `LBPE2E${String(Date.now()).slice(-8)}`;
  await signIn(page, motosShop.ownerPhone, motosShop.ownerPin);
  const before = await motosAt(page, motosShop, "Garoua", MODEL, "hj125");
  expect(before).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.dataset["appProfile"])).toBe("motos");

  await switchTo(page, motosShop.sellerPhone, motosShop.sellerPin);
  await page.goto(v2(motosShop, "vente/nouvelle"));
  const search = page.getByRole("dialog", { name: "Ajouter un article" });
  await search.getByRole("textbox", { name: "Nom ou référence de l'article" }).fill("hj125");
  await search.getByRole("button", { name: new RegExp(`^${MODEL}`) }).click();
  const card = page.getByRole("region", { name: new RegExp(`^${MODEL}`) });
  await expect(card.getByRole("textbox", { name: /Quantité/ })).toHaveCount(0);
  await card.getByLabel("Couleur").selectOption("Rouge");
  await card.getByRole("textbox", { name: "Numéro de châssis (facultatif)" }).fill(chassis);
  await card.getByRole("textbox", { name: "Prix total" }).fill("700000");
  expect(await blockingViolations(page)).toEqual([]);
  await card.getByRole("button", { name: "Valider l'article" }).click();
  const lines = page.getByRole("list", { name: "Articles de la vente" });
  await expect(lines).toContainText(`Rouge · Châssis ${chassis}`);
  await expect(page.getByRole("radio", { name: "Espèces" })).toBeChecked();
  const receipt = await validateSale(page);
  await page.getByRole("button", { name: "Voir le détail de la vente" }).click();
  await expect(page).toHaveURL(/\/ventes\?id=/);
  await expect(page.getByText(`Rouge · Châssis ${chassis}`).first()).toBeVisible();

  await switchTo(page, motosShop.ownerPhone, motosShop.ownerPin);
  await page.goto(v2(motosShop, "ventes"));
  await page.getByRole("textbox", { name: "Rechercher une vente" }).fill(chassis.toLowerCase());
  const found = page.getByRole("list", { name: "Ventes trouvées" });
  await expect(found).toContainText(receipt);
  await expect(found.getByRole("listitem")).toHaveCount(1);
  expect(await motosAt(page, motosShop, "Garoua", MODEL, "hj125")).toBe(before - 1);
  expect(await blockingViolations(page)).toEqual([]);
});
