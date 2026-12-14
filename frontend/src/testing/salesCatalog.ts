/**
 * Catalogue du faux serveur des ventes (tests seulement) : `/profile`, `/payment-modes`,
 * `/stock`, `/articles` servis depuis le monde simulé (`core/gateways/simulated/seed.ts`),
 * dans les formes **générées** de l'API (quantités « 4.000 », unité « UNIT »).
 */
import type { components } from "../core/api/schema.gen";
import { normalize } from "../core/gateways/simulated/simulatedCatalog";
import { BOULAI, GAROUA, LOCATIONS, PAYMENT_MODES } from "../core/gateways/simulated/seed";
import type { World } from "../core/gateways/simulated/world";
import { ownerArticle, profileBody } from "./catalog";

type Schemas = components["schemas"];
type WorldArticle = World["articles"] extends Map<string, infer A> ? A : never;

const decimal = (value: number) => `${String(value)}.000`;

/** Champs de vente du profil Motos (`GET /profile`) : couleur, châssis, moteur. */
const MOTOS_SALE_FIELDS = [
  ["color", "Couleur"],
  ["chassis_number", "Numéro de châssis"],
  ["engine_number", "Numéro de moteur"],
] as const;

export function saleProfile(role: "owner" | "seller", requiresApproval = false) {
  return {
    ...profileBody(role),
    default_location_id: role === "seller" ? GAROUA.id : null,
    min_price_requires_approval: requiresApproval,
    sale_fields: MOTOS_SALE_FIELDS.map(([code, label]) => ({
      code,
      label,
      kind: "text",
      required: false,
      unique: code === "chassis_number",
      choices: [],
    })),
  };
}

/**
 * Profil « Prêt-à-porter » vu par l'écran de vente : ni modèle ni châssis ; simplifié
 * (2026-11-15) : aucun champ de vente, stock réservé au gérant, vente jamais refusée.
 */
export function apparelSaleProfile(role: "owner" | "seller") {
  const field = (code: string, label: string) => ({
    code,
    label,
    kind: "text",
    required: code === "name",
    unique: false,
    choices: [],
  });
  return {
    ...saleProfile(role),
    profile_code: "apparel",
    profile_label: "Prêt-à-porter",
    article_fields: [
      field("name", "Nom"),
      field("reference", "Référence"),
      field("type", "Type"),
      field("brand", "Marque"),
    ],
    sale_fields: [],
    refused_when_out_of_stock: false,
    stock_reserved_to_owner: true,
  };
}

export const paymentModes = () => PAYMENT_MODES.map((mode) => ({ ...mode }));

/** Stock affiché à Garoua (le catalogue peut être en retard sur le réel, cf. seed). */
function listed(article: WorldArticle, locationId: string): number {
  const real = article.stock[locationId] ?? 0;
  return locationId === GAROUA.id ? (article.listed_at_garoua ?? real) : real;
}

function matches(article: WorldArticle, q: string | null): boolean {
  return q === null || normalize(article.name).includes(normalize(q));
}

export function stockMatrix(
  world: World,
  q: string | null,
  role: "owner" | "seller" = "seller",
): Schemas["StockMatrixResponse"] {
  const locations = LOCATIONS.map((place) => ({
    location_id: place.id,
    name: place.name,
    kind: place.id === BOULAI.id ? "warehouse" : "shop",
    is_point_of_sale: place.id !== BOULAI.id,
  }));
  const items = [...world.articles.values()]
    .filter((article) => matches(article, q))
    .map((article) => {
      const total = LOCATIONS.reduce((sum, place) => sum + listed(article, place.id), 0);
      return {
        article_id: article.id,
        display_name: article.name,
        stock_unit: "UNIT",
        cells: LOCATIONS.map((place) => ({
          location_id: place.id,
          sellable: decimal(listed(article, place.id)),
          damaged: "0.000",
        })),
        incoming: "0.000",
        total: decimal(total),
        stock_status: total > 0 ? ("ok" as const) : ("out" as const),
        alert_threshold: "2.000",
        base_price: article.base_price,
        // Coûts du gérant seulement (TR-05) : aucun arrivage simulé, donc non calculables.
        ...(role === "owner" ? { last_cost: null, wac: null, wac_value: null } : {}),
      };
    });
  return { locations, items };
}

/** Pastille servie avec la liste (stock de Garoua) : bas à 2 et moins, rupture à 0. */
function badge(article: WorldArticle): "ok" | "low" | "out" {
  const garoua = listed(article, GAROUA.id);
  return garoua <= 0 ? "out" : garoua <= 2 ? "low" : "ok";
}

/** Vue vendeur d'un article : prix de vente seulement, jamais de coût (TR-05). */
function sellerArticle(article: WorldArticle): Schemas["ArticleResponse"] {
  const raw: Partial<Schemas["ArticleResponse"]> = ownerArticle({
    id: article.id,
    display_name: article.name,
    stock_unit: "UNIT",
    base_price: article.base_price,
    min_price: article.min_price_shared ? article.min_price : null,
    min_price_active: article.min_price_shared ? true : null,
    stock_status: badge(article),
  });
  delete raw.last_cost;
  delete raw.wac;
  return raw as Schemas["ArticleResponse"];
}

/** `GET /articles?sort=best_selling` : classés d'abord (rang), puis par nom. */
export function articleList(world: World, q: string | null, limit: number) {
  const rank = (a: WorldArticle) => a.rank ?? Number.MAX_SAFE_INTEGER;
  const items = [...world.articles.values()]
    .filter((article) => matches(article, q))
    .sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, "fr"))
    .slice(0, limit)
    .map(sellerArticle);
  return { items, next_cursor: null };
}
