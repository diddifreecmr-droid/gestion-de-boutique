/**
 * Gestes communs de l'interface Textile v2 (`/v2/s/:shopId`, frontend/src/v2/) : connexion,
 * vente d'un tissu au mètre, client à crédit. Sélecteurs accessibles (rôles et libellés).
 */
import { expect, type Page, type TestInfo } from "@playwright/test";
import type { SeededShop } from "../fixtures/seed";
import { loginForm, openLogin } from "./login";
import { withAccountLock } from "./loginLock";

export function v2(shop: SeededShop, segment = ""): string {
  return segment === "" ? `/v2/s/${shop.shopId}` : `/v2/s/${shop.shopId}/${segment}`;
}

/** Connexion par téléphone + code ; l'application ouvre la boutique (`/s/:id`). */
export async function signIn(page: Page, phone: string, pin: string): Promise<void> {
  await openLogin(page);
  const form = loginForm(page);
  await form.phone.fill(phone);
  await form.pin.fill(pin);
  await withAccountLock(phone, async () => {
    await form.submit.click();
    await page.waitForURL(/\/s\/[^/]+/);
  });
}

/** Change de compte dans le même onglet (cookies de session effacés). */
export async function switchTo(page: Page, phone: string, pin: string): Promise<void> {
  await page.context().clearCookies();
  await signIn(page, phone, pin);
}

/** Suffixe propre au lancement et au projet : les deux projets partagent le même backend. */
export function unique(info: TestInfo): string {
  const project = info.project.name.startsWith("mobile") ? "M" : "D";
  return `${project}${String(Date.now()).slice(-6)}${String(info.workerIndex)}`;
}

/** Numéro mobile camerounais aléatoire (9 chiffres) : un client neuf par test. */
export function randomPhone(): string {
  return `677${String(Math.floor(Math.random() * 1_000_000)).padStart(6, "0")}`;
}

/** Nouvelle vente : recherche en fenêtre, tissu choisi, longueur en mètres, ligne validée. */
export async function addFabricLine(
  page: Page,
  query: string,
  article: string,
  meters: string,
): Promise<void> {
  const search = page.getByRole("dialog", { name: "Ajouter un article" });
  const lines = page.getByRole("list", { name: "Articles de la vente" });
  // Vente vide : la recherche s'ouvre d'elle-même ; sinon, « Ajouter un article ».
  if ((await lines.count()) > 0) {
    await page.getByRole("button", { name: "Ajouter un article" }).click();
  }
  await expect(search).toBeVisible();
  await search.getByRole("textbox", { name: "Nom ou référence de l'article" }).fill(query);
  await search.getByRole("button", { name: new RegExp(`^${article}`) }).click();
  await page.getByRole("textbox", { name: "Longueur" }).fill(meters);
  await page.getByRole("button", { name: "Valider l'article" }).click();
  await expect(page.getByRole("list", { name: "Articles de la vente" })).toContainText(article);
}

/**
 * Crédit : client neuf (« Ajouter « nom » ») ou existant (proposition), puis acompte. Le nom est
 * au-dessus du paiement (bloc « Client »), le numéro sous le paiement (« Numéro du client »).
 */
export async function creditCustomer(
  page: Page,
  customer: { name: string; phone?: string; existing?: boolean },
  deposit: string,
): Promise<void> {
  await page.getByRole("radio", { name: "Crédit" }).check();
  const block = page.getByRole("region", { name: "Client", exact: true });
  await block.getByRole("textbox", { name: "Nom du client", exact: true }).fill(customer.name);
  const proposals = block.getByRole("list", { name: "Clients proposés" });
  if (customer.existing === true) {
    await proposals.getByRole("button", { name: new RegExp(`^${customer.name}`) }).click();
  } else {
    await proposals.getByRole("button", { name: `Ajouter « ${customer.name} » Nouveau client` }).click();
    if (customer.phone !== undefined) {
      const payment = page.getByRole("region", { name: "Paiement", exact: true });
      await payment.getByRole("textbox", { name: "Numéro du client (facultatif)" }).fill(customer.phone);
    }
  }
  const credit = page.getByRole("region", { name: "Crédit", exact: true });
  await credit.getByRole("textbox", { name: "Acompte versé aujourd'hui" }).fill(deposit);
}

/** Valide la vente et renvoie le numéro du reçu (« V-000123 »). */
export async function validateSale(page: Page): Promise<string> {
  await page.getByRole("button", { name: "Valider la vente" }).click();
  const done = page.getByRole("heading", { level: 1, name: /^Vente enregistrée — reçu n° / });
  await expect(done).toBeVisible();
  const receipt = /V-\d+/.exec((await done.textContent()) ?? "")?.[0];
  if (receipt === undefined) throw new Error("Numéro de reçu introuvable dans la confirmation");
  return receipt;
}

/** Une vente à crédit complète (un tissu), depuis l'écran Nouvelle vente. */
export async function creditSale(
  page: Page,
  shop: SeededShop,
  line: { query: string; article: string; meters: string },
  customer: { name: string; phone?: string; existing?: boolean },
  deposit: string,
): Promise<string> {
  await page.goto(v2(shop, "vente/nouvelle"));
  await addFabricLine(page, line.query, line.article, line.meters);
  await creditCustomer(page, customer, deposit);
  return validateSale(page);
}
