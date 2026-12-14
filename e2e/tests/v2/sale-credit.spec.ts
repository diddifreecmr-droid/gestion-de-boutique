/**
 * Q1-2 — Vente à crédit avec acompte (nouvelle-vente.md § 6 ter, creances.md) : client créé avec
 * la vente, acompte ; le gérant le voit dans Créances avec le reste à payer.
 */
import { expect, test } from "../../fixtures/seed";
import { blockingViolations } from "../../support/axe";
import {
  addFabricLine,
  creditCustomer,
  creditSale,
  randomPhone,
  signIn,
  switchTo,
  unique,
  v2,
} from "../../support/v2";

const SATIN = { query: "satin", article: "Satin — Noir", meters: "4" };

test("crédit + acompte : client neuf, reste visible dans les Créances du gérant", async ({
  page,
  textileShop,
}, info) => {
  const name = `Cliente ${unique(info)}`;
  await signIn(page, textileShop.sellerPhone, textileShop.sellerPin);
  const receipt = await creditSale(page, textileShop, SATIN, { name, phone: randomPhone() }, "1000");
  await expect(page.getByText("Vente à crédit")).toBeVisible();
  await expect(page.getByRole("definition").filter({ hasText: "3 000 FCFA" })).toBeVisible();
  expect(receipt).toMatch(/^V-\d+$/);

  await switchTo(page, textileShop.ownerPhone, textileShop.ownerPin);
  await page.goto(v2(textileShop, "creances"));
  const debtors = page.getByRole("list", { name: "Clients qui doivent" });
  await expect(debtors.getByRole("button", { name: new RegExp(`^${name} .* 3 000 FCFA$`) })).toBeVisible();
  expect(await blockingViolations(page)).toEqual([]);
});

test("crédit : nouveau client SANS numéro (« Numéro du client (facultatif) », B11)", async ({
  page,
  textileShop,
}, info) => {
  const name = `Sans numéro ${unique(info)}`;
  await signIn(page, textileShop.sellerPhone, textileShop.sellerPin);
  await page.goto(v2(textileShop, "vente/nouvelle"));
  await addFabricLine(page, SATIN.query, SATIN.article, "1");
  await creditCustomer(page, { name }, "0");
  await page.getByRole("button", { name: "Valider la vente" }).click();
  await expect(page.getByRole("heading", { level: 1, name: /^Vente enregistrée/ })).toBeVisible();

  await switchTo(page, textileShop.ownerPhone, textileShop.ownerPin);
  await page.goto(v2(textileShop, "creances"));
  const debtors = page.getByRole("list", { name: "Clients qui doivent" });
  await expect(debtors.getByRole("button", { name: new RegExp(`^${name} `) })).toBeVisible();
});
