/**
 * Q1-4 — Arrivage (docs/parcours/stock.md) : le gérant reçoit 2 rouleaux d'un fournisseur connu,
 * ajoute des coûts, laisse le bon à crédit ; la quantité en stock augmente de 2 rouleaux et la
 * dette fournisseur apparaît dans Arrivages et fournisseurs.
 */
import { expect, test } from "../../fixtures/seed";
import { blockingViolations } from "../../support/axe";
import { signIn, v2 } from "../../support/v2";

/** Une couleur par projet (même backend) ; personne ne vend ces tissus dans les autres tests. */
function color(projectName: string): string {
  return projectName.startsWith("mobile") ? "Bleu" : "Vert";
}

async function rolls(page: import("@playwright/test").Page, colorName: string): Promise<number> {
  const list = page.getByRole("list", { name: "Couleurs du tissu Toyobo carelle" });
  const label = await list.getByRole("button", { name: new RegExp(`^${colorName} \\d+ rouleau`) }).textContent();
  const found = /(\d+) rouleau/.exec(label ?? "");
  if (found?.[1] === undefined) throw new Error(`Stock illisible : « ${String(label)} »`);
  return Number(found[1]);
}

test("arrivage : fournisseur, coûts, à crédit → stock + 2 rouleaux", async ({ page, textileShop }, info) => {
  const shade = color(info.project.name);
  await signIn(page, textileShop.ownerPhone, textileShop.ownerPin);
  await page.goto(v2(textileShop, "stock"));
  await page.getByRole("textbox", { name: "Rechercher un tissu" }).fill("toyobo carelle");
  const before = await rolls(page, shade);
  expect(await blockingViolations(page)).toEqual([]);

  await page.getByRole("button", { name: "Nouvel arrivage" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Nouvel arrivage" })).toBeVisible();
  await page.getByRole("textbox", { name: "Fournisseur" }).fill("Tissus");
  await page.getByRole("list", { name: "Fournisseurs proposés" }).getByRole("button", { name: /^Tissus Mokolo Gros/ }).click();
  await page.getByRole("button", { name: "Ajouter un tissu" }).click();
  const search = page.getByRole("dialog", { name: "Ajouter un tissu" });
  await search.getByRole("textbox", { name: "Nom ou référence de l'article" }).fill("toyobo carelle");
  await search.getByRole("button", { name: new RegExp(`^Toyobo carelle — ${shade}`) }).click();
  await page.getByRole("radio", { name: /^En rouleaux/ }).check();
  await page.getByRole("button", { name: "Rouleaux : plus un" }).click();
  await page.getByRole("textbox", { name: "Prix du lot" }).fill("90000");
  await page.getByRole("button", { name: "Valider l'article" }).click();
  await page.getByRole("region", { name: "Coûts" }).getByRole("textbox", { name: "Montant" }).fill("6000");
  await page.getByRole("radio", { name: "À crédit" }).check();
  await page.getByRole("textbox", { name: "Acompte déjà versé" }).fill("0");
  await expect(page.getByRole("region", { name: "Paiement du fournisseur" })).toContainText("96 000 FCFA");
  expect(await blockingViolations(page)).toEqual([]);
  await page.getByRole("button", { name: "Valider l'arrivage" }).click();

  await expect(page.getByRole("status").filter({ hasText: "Arrivage enregistré" })).toBeVisible();
  await page.getByRole("textbox", { name: "Rechercher un tissu" }).fill("toyobo carelle");
  await expect.poll(() => rolls(page, shade)).toBe(before + 2);

  await page.goto(v2(textileShop, "plus/fournisseurs"));
  const arrivals = page.getByRole("list", { name: "Arrivages" }).getByRole("listitem");
  await expect(arrivals.filter({ hasText: "Tissus Mokolo Gros · 1 tissu" }).first()).toContainText("96 000 FCFA");
});
