/**
 * Aides des tests du Nouvel arrivage v2 : boutique Textile « Mode Maroua » servie par le faux
 * serveur d'`arrivalServer`, ouverture de l'écran et gestes courants.
 */
import { screen, within } from "@testing-library/react";
import type userEvent from "@testing-library/user-event";
import type { PurchaseCreate } from "../../../core/gateways/purchasingContract";
import type { Call } from "../../../testing/fakeApi";
import { renderApp } from "../../../testing/renderApp";
import { arrivalRoutes, PURCHASES, V2_ARRIVAL, type Routes } from "./arrivalServer";
import { ADD_FABRIC, VALIDATE_ARRIVAL } from "./arrivalText";

export * from "./arrivalServer";
export { money, plain, priceField } from "../../../testing/renderSale";

export function openArrival(role: "owner" | "seller" = "owner", extra: Routes = {}) {
  return renderApp(V2_ARRIVAL, arrivalRoutes(role, extra));
}

type User = ReturnType<typeof userEvent.setup>;

export const searchDialog = () => screen.findByRole("dialog", { name: ADD_FABRIC });
export const card = (name: string) => within(screen.getByRole("region", { name }));
export const linesList = () => screen.getByRole("list", { name: "Tissus de l'arrivage" });
export const addButton = () => screen.getByRole("button", { name: ADD_FABRIC });
export const validateArrival = () => screen.getByRole("button", { name: VALIDATE_ARRIVAL });
export const mainAlert = () => within(screen.getByRole("main")).findByRole("alert");

/** Choisit un fournisseur proposé pendant la frappe. */
export async function chooseSupplier(user: User, typed: string, name: string) {
  await user.type(await screen.findByLabelText("Fournisseur"), typed);
  const list = await screen.findByRole("list", { name: "Fournisseurs proposés" });
  await user.click(within(list).getByRole("button", { name: new RegExp(name) }));
}

/** Ouvre « Ajouter un tissu », tape `query` et choisit le tissu `name`. */
export async function addFabric(user: User, query: string, name: string) {
  await user.click(addButton());
  const dialog = await searchDialog();
  await user.type(within(dialog).getByLabelText("Nom ou référence de l'article"), query);
  const list = await within(dialog).findByRole(
    "list",
    { name: "Articles trouvés" },
    { timeout: 3000 },
  );
  await user.click(within(list).getByRole("button", { name: new RegExp(name) }));
}

/** Corps du `index`-ième `POST /purchases` reçu. */
export function sentPurchase(calls: readonly Call[], index = 0): PurchaseCreate {
  const found = calls.filter((call) => `${call.method} ${call.url}` === PURCHASES);
  const call = found[index];
  if (call === undefined) throw new Error(`Aucun arrivage envoyé n° ${String(index)}`);
  return call.body as PurchaseCreate;
}
