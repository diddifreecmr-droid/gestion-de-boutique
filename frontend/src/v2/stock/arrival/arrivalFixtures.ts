/**
 * Faux serveur et aides du Nouvel arrivage v2 (tests seulement) : boutique Textile « Mode
 * Maroua », deux tissus trouvables par la recherche (un en rouleaux de 30 m, un au mètre
 * seulement), deux fournisseurs, `POST /purchases` qui rejoue le corps reçu.
 */
import { screen, within } from "@testing-library/react";
import type userEvent from "@testing-library/user-event";
import type { components } from "../../../core/api/schema.gen";
import type { Purchase, PurchaseCreate, Supplier } from "../../../core/gateways/purchasingContract";
import { apparelShop, STORE_ID } from "../../../testing/apparelShop";
import { ownerArticle } from "../../../testing/catalog";
import { json, type Call, type Reply } from "../../../testing/fakeApi";
import { purchase, supplier } from "../../../testing/purchasing";
import { renderApp } from "../../../testing/renderApp";
import { API, matrix, STOCK, V2_STOCK } from "../stockFixtures";
import { ADD_FABRIC, VALIDATE_ARRIVAL } from "./arrivalText";

export { money, plain, priceField } from "../../../testing/renderSale";

type Schemas = components["schemas"];
type Routes = Record<string, Reply | Reply[]>;

export const V2_ARRIVAL = `${V2_STOCK}/arrivage`;
export const PURCHASES = `POST ${API}/purchases`;
export const SUPPLIERS = `GET ${API}/suppliers`;
export const NEW_SUPPLIER = `POST ${API}/suppliers`;

export interface FabricFixture {
  id: string;
  name: string;
  /** Longueur d'un rouleau ; `null` : tissu au mètre seulement. */
  roll: string | null;
  stock: string;
  basePrice: number;
}

export const TERGAL: FabricFixture = {
  id: "art-tergal-gris",
  name: "Tergal — Gris",
  roll: "30.0",
  stock: "105.000",
  basePrice: 1500,
};
export const WAX: FabricFixture = {
  id: "art-wax-rouge",
  name: "Wax — Rouge",
  roll: null,
  stock: "90.000",
  basePrice: 2000,
};
export const FABRICS: readonly FabricFixture[] = [TERGAL, WAX];

export const MBARGA: Supplier = supplier({
  id: "sup-mbarga",
  name: "Éts Mbarga",
  phone: "+237699124578",
  city: "Maroua",
});
export const MBASSI: Supplier = supplier({
  id: "sup-mbassi",
  name: "Mbassi Textiles",
  phone: "+237677401102",
  city: null,
});

function articleBody(fabric: FabricFixture): Schemas["ArticleResponse"] {
  return ownerArticle({
    id: fabric.id,
    display_name: fabric.name,
    brand: null,
    model: null,
    fabric: fabric.name.split(" — ")[0] ?? null,
    stock_unit: "METER",
    sold_by_piece: fabric.roll !== null,
    piece_length_m: fabric.roll,
    attributes: {},
    base_price: fabric.basePrice,
    base_price_piece: null,
    min_price: null,
    last_cost: null,
    wac: null,
  });
}

function searchMatrix(found: readonly FabricFixture[]): Schemas["StockMatrixResponse"] {
  return {
    locations: [{ location_id: STORE_ID, name: "Boutique", kind: "shop", is_point_of_sale: true }],
    items: found.map((fabric) => ({
      article_id: fabric.id,
      display_name: fabric.name,
      stock_unit: "METER",
      cells: [{ location_id: STORE_ID, sellable: fabric.stock, damaged: "0.000" }],
      incoming: "0.000",
      total: fabric.stock,
      stock_status: "ok" as const,
      alert_threshold: "2",
      base_price: fabric.basePrice,
      last_cost: 1050,
      wac: 1050,
      wac_value: 100_000,
    })),
  };
}

const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

function queryOf(key: string): string | null {
  const at = key.indexOf("?");
  return at < 0 ? null : new URLSearchParams(key.slice(at + 1)).get("q");
}

/** Mètres entrés en stock pour une ligne reçue (rouleaux de 30 m). */
function stockQuantity(line: PurchaseCreate["lines"][number]): string {
  const quantity = Number(line.quantity);
  const meters = line.unit === "PIECE" ? quantity * 30 : quantity;
  return meters.toFixed(3);
}

/** `POST /purchases` : rejoue le corps reçu en réponse 201 (le serveur reste juge des chiffres). */
export function recordPurchase(call: Call): Response {
  const body = call.body as PurchaseCreate;
  const lines: Purchase["lines"] = body.lines.map((line) => ({
    article_id: line.article_id,
    quantity: line.quantity,
    unit: line.unit ?? "METER",
    stock_quantity: stockQuantity(line),
    stock_unit: "METER",
    unit_price: 0,
    total: line.line_total ?? 0,
    line_total: line.line_total ?? 0,
    line_total_entered: true,
    fee_share: 0,
    final_unit_cost: 0,
  }));
  const merchandise = lines.reduce((sum, line) => sum + line.line_total, 0);
  const fees = (body.fees ?? []).reduce((sum, fee) => sum + fee.amount, 0);
  const paid = (body.payments ?? []).reduce((sum, payment) => sum + payment.amount, 0);
  return json(
    201,
    purchase({
      id: body.id ?? "p-new",
      number: "A-000013",
      supplier_id: body.supplier_id ?? null,
      invoice_ref: body.invoice_ref ?? null,
      lines,
      fees: (body.fees ?? []).map((fee) => ({ ...fee, label: fee.label ?? null })),
      article_count: lines.length,
      merchandise_total: merchandise,
      fees_total: fees,
      total: merchandise + fees,
      paid,
      paid_total: paid,
      balance: merchandise + fees - paid,
      payments: [],
    }),
  );
}

/** Routes de l'arrivage : la boutique Textile, la recherche de tissus filtrée, les référentiels. */
export function arrivalRoutes(role: "owner" | "seller", extra: Routes = {}): Routes {
  const shop = apparelShop("textile", role);
  const own: Routes = {
    [STOCK]: json(200, matrix(role)),
    [SUPPLIERS]: json(200, { items: [MBARGA, MBASSI] }),
    [PURCHASES]: recordPurchase,
    ...extra,
  };
  return new Proxy(own, {
    get(target, key) {
      if (typeof key !== "string") return Reflect.get(target, key) as unknown;
      if (key in target) return Reflect.get(target, key) as unknown;
      const q = queryOf(key);
      if (q !== null) {
        const found = FABRICS.filter((fabric) => fold(fabric.name).includes(fold(q)));
        if (key.startsWith(`GET ${API}/articles?`)) {
          return json(200, { items: found.map(articleBody), next_cursor: null });
        }
        if (key.startsWith(`GET ${API}/stock?`)) return json(200, searchMatrix(found));
      }
      return Reflect.get(shop, key) as unknown;
    },
  });
}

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
