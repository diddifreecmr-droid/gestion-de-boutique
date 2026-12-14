/**
 * Motos v2 (docs/parcours/motos.md « Stock », « Arrivage ») : le stock se lit lieu par lieu
 * (Garoua · Garoua-Boulaï · Ngaoundéré · Tous) ; un arrivage reçu à Ngaoundéré n'augmente que
 * Ngaoundéré (et « Tous »), jamais Garoua.
 */
import { expect, test } from "../../fixtures/seed";
import { blockingViolations } from "../../support/axe";
import { signIn, v2 } from "../../support/v2";
import { motosAt } from "../../support/motos";

const MODEL = "Yamaha Crux 110";

test("stock par lieu : arrivage de 2 motos reçu à Ngaoundéré", async ({ page, motosShop }) => {
  await signIn(page, motosShop.ownerPhone, motosShop.ownerPin);
  await page.goto(v2(motosShop, "stock"));
  const places = page.getByRole("radiogroup", { name: "Lieu du stock" });
  await expect(places.getByRole("radio")).toHaveText([
    "Garoua",
    "Garoua-Boulaï",
    "Ngaoundéré",
    "Tous",
  ]);
  await expect(places.getByRole("radio", { name: "Garoua", exact: true })).toBeChecked();
  await expect(page.getByRole("heading", { name: "Articles à Garoua" })).toBeVisible();
  expect(await blockingViolations(page)).toEqual([]);
  const garoua = await motosAt(page, motosShop, "Garoua", MODEL, "crux");
  const ngaoundere = await motosAt(page, motosShop, "Ngaoundéré", MODEL, "crux");
  const all = await motosAt(page, motosShop, "Tous", MODEL, "crux");

  await page.goto(v2(motosShop, "stock/arrivage"));
  await page.getByRole("textbox", { name: "Fournisseur" }).fill("Haojue");
  await page
    .getByRole("list", { name: "Fournisseurs proposés" })
    .getByRole("button", { name: /^Haojue Cameroun/ })
    .click();
  const reception = page.getByRole("radiogroup", { name: "Lieu de réception" });
  await expect(reception.getByRole("radio", { name: "Garoua", exact: true })).toBeChecked();
  await reception.getByRole("radio", { name: "Ngaoundéré" }).click();
  await page.getByRole("button", { name: "Ajouter un modèle" }).click();
  const search = page.getByRole("dialog", { name: "Ajouter un modèle" });
  await search.getByRole("textbox", { name: "Nom ou référence de l'article" }).fill("crux");
  await search.getByRole("button", { name: new RegExp(`^${MODEL}`) }).click();
  const card = page.getByRole("region", { name: new RegExp(`^${MODEL}`) });
  await card.getByRole("textbox", { name: "Quantité reçue" }).fill("2");
  await card.getByRole("textbox", { name: "Prix du lot" }).fill("1400000");
  await card.getByRole("button", { name: "Valider l'article" }).click();
  await expect(page.getByRole("list", { name: "Modèles de l'arrivage" })).toContainText("2 motos");
  await page.getByRole("button", { name: "Valider l'arrivage" }).click();
  await expect(page.getByText(/Arrivage enregistré : 1 modèle, 2\s*motos/)).toBeVisible();

  expect(await motosAt(page, motosShop, "Ngaoundéré", MODEL, "crux")).toBe(ngaoundere + 2);
  expect(await motosAt(page, motosShop, "Garoua", MODEL, "crux")).toBe(garoua);
  expect(await motosAt(page, motosShop, "Tous", MODEL, "crux")).toBe(all + 2);
});
