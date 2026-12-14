/**
 * Motos v2 (docs/parcours/deplacements.md) : le gérant déplace 3 motos de Garoua vers
 * Ngaoundéré (elles quittent Garoua tout de suite, « En route »), puis en reçoit 2 : Ngaoundéré
 * gagne 2 motos, la 3ᵉ reste en route (dans aucun lieu, donc absente de « Tous »).
 */
import { expect, test } from "../../fixtures/seed";
import { blockingViolations } from "../../support/axe";
import { motosAt } from "../../support/motos";
import { signIn, v2 } from "../../support/v2";

const MODEL = "Sanili SL125-7";
const QUERY = "sanili";

test("déplacement Garoua → Ngaoundéré reçu en partie", async ({ page, motosShop }) => {
  await signIn(page, motosShop.ownerPhone, motosShop.ownerPin);
  const garoua = await motosAt(page, motosShop, "Garoua", MODEL, QUERY);
  const ngaoundere = await motosAt(page, motosShop, "Ngaoundéré", MODEL, QUERY);
  const all = await motosAt(page, motosShop, "Tous", MODEL, QUERY);
  expect(garoua).toBeGreaterThanOrEqual(3);

  await page.goto(v2(motosShop, "plus"));
  await page.getByRole("button", { name: "Déplacements" }).click();
  await page.getByRole("button", { name: "Nouveau déplacement" }).click();
  const from = page.getByRole("radiogroup", { name: "De (départ)" });
  await from.getByRole("radio", { name: "Garoua", exact: true }).click();
  await page
    .getByRole("radiogroup", { name: "Vers (arrivée)" })
    .getByRole("radio", { name: "Ngaoundéré" })
    .click();
  await page.getByRole("button", { name: "Ajouter un modèle" }).click();
  const picker = page.getByRole("dialog", { name: "Ajouter un modèle" });
  await picker.getByRole("textbox", { name: "Marque ou modèle" }).fill(QUERY);
  await picker.getByRole("button", { name: new RegExp(`^${MODEL}`) }).click();
  await page.getByRole("textbox", { name: `Nombre de motos — ${MODEL}` }).fill("3");
  await expect(page.getByRole("region", { name: "À déplacer" })).toContainText("3 motos");
  expect(await blockingViolations(page)).toEqual([]);
  await page.getByRole("button", { name: "Valider le déplacement" }).click();

  const notice = page.getByText(/^Déplacement T-\d+ enregistré$/);
  await expect(notice).toBeVisible();
  const number = /T-\d+/.exec((await notice.textContent()) ?? "")?.[0];
  if (number === undefined) throw new Error("Numéro du déplacement introuvable");
  expect(await motosAt(page, motosShop, "Garoua", MODEL, QUERY)).toBe(garoua - 3);

  await page.goto(v2(motosShop, "plus/deplacements"));
  await page
    .getByRole("list", { name: "En route" })
    .getByRole("button", { name: new RegExp(number) })
    .click();
  const received = page.getByRole("textbox", { name: MODEL });
  await expect(received).toHaveValue("3");
  await received.fill("2");
  await page.getByRole("button", { name: "Confirmer la réception" }).click();
  await expect(page.getByText("Reçu en partie").first()).toBeVisible();
  await expect(received).toHaveValue("1");

  expect(await motosAt(page, motosShop, "Garoua", MODEL, QUERY)).toBe(garoua - 3);
  expect(await motosAt(page, motosShop, "Ngaoundéré", MODEL, QUERY)).toBe(ngaoundere + 2);
  expect(await motosAt(page, motosShop, "Tous", MODEL, QUERY)).toBe(all - 1);
});
