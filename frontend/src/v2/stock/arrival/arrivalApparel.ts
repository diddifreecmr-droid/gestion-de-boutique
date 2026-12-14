/**
 * Faux serveur du Nouvel arrivage v2 d'une boutique **Prêt-à-porter** (tests seulement) : un
 * article à la pièce trouvable par la recherche, les fournisseurs de l'arrivage Textile,
 * `POST /purchases` qui rejoue le corps reçu en pièces.
 */
import type { components } from "../../../core/api/schema.gen";
import type { Purchase, PurchaseCreate } from "../../../core/gateways/purchasingContract";
import { apparelShop, STORE_ID } from "../../../testing/apparelShop";
import { APPAREL_STOCK_URL, apparelMatrix } from "../../../testing/apparelStock";
import { ownerArticle } from "../../../testing/catalog";
import { json, type Call } from "../../../testing/fakeApi";
import { purchase } from "../../../testing/purchasing";
import { API } from "../stockFixtures";
import { MBARGA, MBASSI, PURCHASES, SUPPLIERS, type Routes } from "./arrivalServer";

type Schemas = components["schemas"];

export const CHEMISE = { id: "art-chemise-ml", name: "Chemise homme — manches longues" };

function chemiseArticle(): Schemas["ArticleResponse"] {
  return ownerArticle({
    id: CHEMISE.id,
    display_name: CHEMISE.name,
    brand: null,
    model: null,
    stock_unit: "PIECE",
    attributes: {},
    base_price: 1500,
    min_price: null,
    last_cost: null,
    wac: null,
  });
}

function chemiseMatrix(): Schemas["StockMatrixResponse"] {
  return {
    locations: [{ location_id: STORE_ID, name: "Boutique", kind: "shop", is_point_of_sale: true }],
    items: [
      {
        article_id: CHEMISE.id,
        display_name: CHEMISE.name,
        stock_unit: "PIECE",
        cells: [{ location_id: STORE_ID, sellable: "105.000", damaged: "0.000" }],
        incoming: "0.000",
        total: "105.000",
        stock_status: "ok",
        alert_threshold: "20",
        base_price: 1500,
        last_cost: 1050,
        wac: 1050,
        wac_value: 110_250,
      },
    ],
  };
}

/** `POST /purchases` : les pièces reçues entrent telles quelles en stock (unité PIECE). */
function recordPieces(call: Call): Response {
  const body = call.body as PurchaseCreate;
  const lines: Purchase["lines"] = body.lines.map((line) => ({
    article_id: line.article_id,
    quantity: line.quantity,
    unit: line.unit ?? "PIECE",
    stock_quantity: `${line.quantity}.000`,
    stock_unit: "PIECE",
    unit_price: 0,
    total: line.line_total ?? 0,
    line_total: line.line_total ?? 0,
    line_total_entered: true,
    fee_share: 0,
    final_unit_cost: 0,
  }));
  const total = lines.reduce((sum, line) => sum + line.line_total, 0);
  return json(
    201,
    purchase({
      id: body.id ?? "p-new",
      number: "A-000014",
      supplier_id: body.supplier_id ?? null,
      lines,
      fees: [],
      fees_total: 0,
      article_count: lines.length,
      merchandise_total: total,
      total,
      payments: [],
    }),
  );
}

/** Routes de l'arrivage Prêt-à-porter du gérant. */
export function apparelArrivalRoutes(): Routes {
  const shop = apparelShop("apparel", "owner");
  const own: Routes = {
    [APPAREL_STOCK_URL]: json(200, apparelMatrix("owner")),
    [SUPPLIERS]: json(200, { items: [MBARGA, MBASSI] }),
    [PURCHASES]: recordPieces,
  };
  return new Proxy(own, {
    get(target, key) {
      if (typeof key !== "string") return Reflect.get(target, key) as unknown;
      if (key in target) return Reflect.get(target, key) as unknown;
      if (key.startsWith(`GET ${API}/articles?`)) {
        return json(200, { items: [chemiseArticle()], next_cursor: null });
      }
      if (key.startsWith(`GET ${API}/stock?`)) return json(200, chemiseMatrix());
      return Reflect.get(shop, key) as unknown;
    },
  });
}
