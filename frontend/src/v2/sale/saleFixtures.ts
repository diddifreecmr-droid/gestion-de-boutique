/** Faux serveur et aides de la Nouvelle vente v2 (tests seulement) : boutique Textile. */
import { screen, within } from "@testing-library/react";
import type userEvent from "@testing-library/user-event";
import type { Reply } from "../../testing/fakeApi";
import { SHOP_A } from "../../testing/fakeApi";
import { renderApp } from "../../testing/renderApp";
import type { SaleRole } from "../../testing/salesServer";
import { BAZIN, textileWorld, WX, type TextileArticle } from "../../testing/textileSale";
import { V2_SEGMENTS, v2Path } from "../shell/v2Paths";

export { money, plain, priceField, replaceText, sentSale } from "../../testing/renderSale";
export { BAZIN, WX };

export const V2_SALE = v2Path(SHOP_A, V2_SEGMENTS.newSale);
export const V2_HOME = v2Path(SHOP_A);
export const SALES_URL = `POST /api/v1/shops/${SHOP_A}/sales`;

/**
 * Vente v2 ouverte sur le faux serveur Textile ; `extra` remplace des routes précises (y
 * compris celles que le monde Textile sert lui-même, comme `POST /sales`).
 */
export function openV2Sale(
  role: SaleRole = "seller",
  articles: TextileArticle[] = [WX, BAZIN],
  extra: Record<string, Reply | Reply[]> = {},
) {
  const world = textileWorld(role, articles);
  const routes = new Proxy(world.routes, {
    get(target, key) {
      if (typeof key === "string" && key in extra) return extra[key];
      return Reflect.get(target, key) as unknown;
    },
  });
  const view = renderApp(V2_SALE, routes);
  return { ...view, ...world, recordSale: world.server.recordSale };
}

type User = ReturnType<typeof userEvent.setup>;

export const searchDialog = () => screen.findByRole("dialog", { name: "Ajouter un article" });
export const card = (name: string) => within(screen.getByRole("region", { name }));
export const linesList = () => screen.getByRole("list", { name: "Articles de la vente" });
export const addButton = () => screen.getByRole("button", { name: "Ajouter un article" });
export const validateSale = () => screen.getByRole("button", { name: "Valider la vente" });
export const mainAlert = () => within(screen.getByRole("main")).findByRole("alert");

/** Tape `query` dans la fenêtre de recherche et choisit l'article `name`. */
export async function pickArticle(user: User, query: string, name: string) {
  const dialog = await searchDialog();
  await user.type(within(dialog).getByLabelText("Nom ou référence de l'article"), query);
  // Pause de ~0,3 s avant la recherche (étape 2) : on laisse plus de temps sous charge.
  const list = await within(dialog).findByRole(
    "list",
    { name: "Articles trouvés" },
    { timeout: 3000 },
  );
  await user.click(within(list).getByRole("button", { name: new RegExp(name) }));
}

/** Ouvre la vente et pose une première ligne au mètre complète (longueur, prix de base). */
export async function openWithLine(role: SaleRole = "seller", extra = {}) {
  const view = openV2Sale(role, [WX, BAZIN], extra);
  await pickArticle(view.user, "wax", "Wax Fleur de mariage");
  await view.user.type(screen.getByLabelText("Longueur"), "3");
  return view;
}
