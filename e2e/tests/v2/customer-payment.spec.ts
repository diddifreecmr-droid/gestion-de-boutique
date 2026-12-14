/**
 * Q1-3 — Versement d'un client (creances.md, spec v2 § 6 : réparti du plus ancien au plus récent).
 * Deux achats à crédit ; un versement plus petit que le reste du premier ne touche que lui.
 */
import { expect, test } from "../../fixtures/seed";
import { blockingViolations } from "../../support/axe";
import { creditSale, randomPhone, signIn, switchTo, unique, v2 } from "../../support/v2";

const satin = (meters: string) => ({ query: "satin", article: "Satin — Noir", meters });

test("versement : le solde baisse, le plus ancien crédit est payé d'abord", async ({
  page,
  textileShop,
}, info) => {
  const name = `Client ${unique(info)}`;
  await signIn(page, textileShop.sellerPhone, textileShop.sellerPin);
  // Achat 1 : 4 000 − 1 000 = 3 000 ; achat 2 : 2 000 − 0 = 2 000 ; total dû 5 000.
  const first = await creditSale(page, textileShop, satin("4"), { name, phone: randomPhone() }, "1000");
  const second = await creditSale(page, textileShop, satin("2"), { name, existing: true }, "0");

  await page.goto(v2(textileShop, "creances"));
  const form = page.getByRole("form", { name: "Enregistrer un versement" });
  await form.getByRole("textbox", { name: "Client" }).fill(name);
  await form.getByRole("list", { name: "Clients proposés" }).getByRole("button", { name: new RegExp(`^${name}`) }).click();
  await expect(form.locator("p", { hasText: "Reste à payer" })).toContainText("5 000 FCFA");
  await form.getByRole("textbox", { name: "Montant" }).fill("1500");
  expect(await blockingViolations(page)).toEqual([]);
  await form.getByRole("button", { name: "Valider le versement" }).click();

  const done = page.getByRole("region", { name: "Versement enregistré" });
  await expect(done.locator("p", { hasText: "Reste à payer" })).toContainText("3 500 FCFA");
  const applied = done.getByRole("list", { name: "Appliqué aux achats" });
  await expect(applied.getByRole("listitem")).toHaveCount(1);
  await expect(applied.getByRole("listitem")).toContainText(first);
  await expect(applied.getByRole("listitem")).toContainText("reste 1 500 FCFA");
  await expect(applied).not.toContainText(second);

  await switchTo(page, textileShop.ownerPhone, textileShop.ownerPin);
  await page.goto(v2(textileShop, "creances"));
  await page.getByRole("list", { name: "Clients qui doivent" }).getByRole("button", { name: new RegExp(`^${name} `) }).click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  await expect(page.getByRole("region", { name: "Reste à payer" })).toContainText("3 500 FCFA");
  const purchases = page.getByRole("list", { name: "Achats à crédit" });
  await expect(purchases.getByRole("listitem").filter({ hasText: first })).toContainText("versé 2 500 FCFA");
  await expect(purchases.getByRole("listitem").filter({ hasText: second })).toContainText("versé 0 FCFA");
  expect(await blockingViolations(page)).toEqual([]);
});
