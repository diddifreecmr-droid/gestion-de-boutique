/**
 * Faux serveur de la vente **Prêt-à-porter** v2 (tests seulement), au-dessus du faux serveur
 * des ventes : profil Prêt-à-porter (mot « pièce »), un seul lieu « Boutique », articles à la
 * pièce (`PIECE`, vente « unit »), `POST /sales` jamais refusé ; la ligne garde son « Détail »
 * (`note`), rendu dans la vente et le reçu. Le gérant voit les pièces, l'employé la pastille.
 */
import type { components } from "../core/api/schema.gen";
import {
  linePriceOf,
  type RecordSaleCommand,
  type SaleResult,
} from "../core/gateways/salesContract";
import { ownerArticle } from "./catalog";
import { apiError, json, type Call } from "./fakeApi";
import { saleReceipt } from "./receipts";
import { paymentModes, saleProfile } from "./salesCatalog";
import { API, saleServer, type SaleRole } from "./salesServer";
import { servedProfile } from "./servedProfile";
import { BOUTIQUE } from "./textileSale";
import { saleResult } from "./textileSaleResult";

type Schemas = components["schemas"];

export interface ApparelArticle {
  id: string;
  name: string;
  /** Pièces à la Boutique (« 105 »). */
  stock: string;
  base_price: number;
}

export const CHEMISE: ApparelArticle = {
  id: "art-chemise",
  name: "Chemise homme — manches longues",
  stock: "105",
  base_price: 1_500,
};
export const ROBE: ApparelArticle = {
  id: "art-robe",
  name: "Robe — fleurs",
  stock: "12",
  base_price: 4_500,
};

function profile(role: SaleRole) {
  return {
    ...servedProfile("apparel", role),
    default_location_id: role === "seller" ? BOUTIQUE.id : null,
    min_price_requires_approval: false,
    receipt: saleProfile(role).receipt,
  };
}

function articleView(article: ApparelArticle, role: SaleRole): Schemas["ArticleResponse"] {
  const raw: Partial<Schemas["ArticleResponse"]> = ownerArticle({
    id: article.id,
    display_name: article.name,
    brand: null,
    model: null,
    stock_unit: "PIECE",
    attributes: {},
    base_price: article.base_price,
    min_price: null,
    ...(role === "seller" ? { stock_status: "ok" } : {}),
  });
  delete raw.last_cost;
  delete raw.wac;
  return raw as Schemas["ArticleResponse"];
}

function matrix(articles: readonly ApparelArticle[]): Schemas["StockMatrixResponse"] {
  return {
    locations: [
      { location_id: BOUTIQUE.id, name: BOUTIQUE.name, kind: "shop", is_point_of_sale: true },
    ],
    items: articles.map((article) => ({
      article_id: article.id,
      display_name: article.name,
      stock_unit: "PIECE",
      cells: [{ location_id: BOUTIQUE.id, sellable: article.stock, damaged: "0" }],
      incoming: "0",
      total: article.stock,
      stock_status: "ok" as const,
      alert_threshold: "2",
      base_price: article.base_price,
    })),
  };
}

/** Vente enregistrée : lignes à la pièce, total au franc, « Détail » gardé (sans effet stock). */
function apparelResult(body: RecordSaleCommand, byId: Map<string, ApparelArticle>, rank: number) {
  const lines = body.lines.map((line) => {
    const article = byId.get(line.article_id);
    if (article === undefined) throw new Error("Faux serveur : article de la vente");
    if (line.sale_mode !== "unit")
      throw new Error(`Faux serveur : mode « ${String(line.sale_mode)} »`);
    const price = linePriceOf(line);
    return {
      article_id: article.id,
      article_name: article.name,
      sale_mode: "unit",
      quantity: line.quantity,
      stock_quantity: line.quantity,
      stock_unit: "PIECE",
      base_price: article.base_price,
      unit_price: price.unit_price,
      line_total: price.line_total_entered
        ? price.line_total
        : Number(line.quantity) * price.unit_price,
      line_total_entered: price.line_total_entered,
      details: [],
      note: line.note ?? null,
    };
  });
  const total = lines.reduce((sum, line) => sum + line.line_total, 0);
  const sale: SaleResult = { ...saleResult({ ...body, lines: [] }, new Map(), rank), lines };
  return { ...sale, total, paid: body.kind === "credit" ? sale.paid : total };
}

/** Routes du faux serveur Prêt-à-porter pour `role`, sur les articles donnés. */
export function apparelWorld(role: SaleRole, articles: ApparelArticle[] = [CHEMISE, ROBE]) {
  const server = saleServer(role, { [`GET ${API}/profile`]: json(200, profile(role)) });
  const byId = new Map(articles.map((article) => [article.id, article]));
  const sales: SaleResult[] = [];
  const record = (call: Call) => {
    const body = call.body as RecordSaleCommand;
    server.recordSale("shop", body);
    const sale = apparelResult(body, byId, sales.length + 1);
    sales.push(sale);
    return json(201, sale);
  };
  const receipt = (call: Call) => {
    const sale = sales.find((one) => call.url.includes(one.id));
    if (sale === undefined) throw new Error("Faux serveur : reçu d'une vente inconnue");
    const lines = sale.lines.map((line) => ({ ...line, quantity_label: line.quantity }));
    return json(
      200,
      saleReceipt({ sale_id: sale.id, number: sale.number, lines, total: sale.total }),
    );
  };
  const routes = new Proxy(server.routes, {
    get(target, key) {
      if (typeof key !== "string") return Reflect.get(target, key) as unknown;
      if (key.startsWith(`GET ${API}/articles`)) {
        return json(200, {
          items: articles.map((one) => articleView(one, role)),
          next_cursor: null,
        });
      }
      if (key.startsWith(`GET ${API}/stock`)) {
        if (role === "seller") return apiError(403, "PERMISSION_DENIED", "Stock réservé");
        return json(200, matrix(articles));
      }
      if (key === `GET ${API}/payment-modes`) return json(200, paymentModes());
      if (key === `POST ${API}/sales`) return record;
      if (key.startsWith(`GET ${API}/sales/`) && key.endsWith("/receipt")) return receipt;
      return Reflect.get(target, key) as unknown;
    },
  });
  return { server, routes, sales };
}
