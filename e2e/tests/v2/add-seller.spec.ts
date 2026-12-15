/**
 * Plus → Réglages → Vendeurs (P8, P8 bis) : le gérant crée un vendeur sur la vraie API. Le
 * serveur exige un lieu de vente habituel pour un vendeur (MEM-01) : avec un seul point de vente,
 * l'écran le choisit d'office ; le code provisoire s'affiche une fois.
 */
import { expect, test } from "../../fixtures/seed";
import { signIn, v2 } from "../../support/v2";

test("ajouter un vendeur : compte créé, code provisoire affiché", async ({
  page,
  textileShop,
}) => {
  // Numéro propre à chaque passage : un numéro déjà connu rattacherait le compte existant.
  const phone = `69${String(Date.now()).slice(-7)}`;
  await signIn(page, textileShop.ownerPhone, textileShop.ownerPin);
  await page.goto(v2(textileShop, "plus/reglages/vendeurs"));
  await page.getByRole("button", { name: "Ajouter un vendeur" }).click();
  const form = page.getByRole("form", { name: "Ajouter un vendeur" });
  await form.getByRole("textbox", { name: "Nom" }).fill(`Vendeur ${phone}`);
  await form.getByRole("textbox", { name: "Numéro de téléphone" }).fill(phone);
  const choices = form.getByRole("radio");
  if ((await choices.count()) > 0) await choices.first().click();
  await form.getByRole("button", { name: "Créer le compte" }).click();
  const code = page.getByRole("region", {
    name: `Compte créé : Vendeur ${phone}`,
  });
  await expect(code).toBeVisible();
  await expect(code.getByText(/^\d{6}$/)).toBeVisible();
});
