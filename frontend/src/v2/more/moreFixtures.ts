/** Faux serveur et données de l'onglet Plus v2 (tests seulement) : boutique Textile « Mode Maroua ». */
import type { components } from "../../core/api/schema.gen";
import type { Purchase } from "../../core/gateways/purchasingContract";
import { apparelShop, type ShopRole } from "../../testing/apparelShop";
import { SHOP_A, type Reply } from "../../testing/fakeApi";
import { purchase } from "../../testing/purchasing";
import { renderApp } from "../../testing/renderApp";
import { member } from "../../testing/shopSettingsApi";
import type { SupplierAccount } from "./moreDeps";

type Schemas = components["schemas"];

export const V2_HOME = `/v2/s/${SHOP_A}`;
export const V2_MORE = `${V2_HOME}/plus`;
export const API = `/api/v1/shops/${SHOP_A}`;
/** Horloge des tests : 11/11/2026 à 11 h (Douala) ; fenêtres lues par les écrans. */
export const NOW = "2026-11-11T10:00:00Z";
export const SUPPLIERS_URL = `GET ${API}/suppliers`;
export const PURCHASES_URL = `GET ${API}/purchases?from=2025-11-11&to=2026-11-11`;
export const sheetUrl = (id: string) => `GET ${API}/suppliers/${id}`;
export const payUrl = (id: string) => `POST ${API}/suppliers/${id}/payments`;
export const EXPENSES_URL = `GET ${API}/expenses?from=2026-11-01&to=2026-11-30`;
export const EXPENSES_POST = `POST ${API}/expenses`;
export const MEMBERS_URL = `GET ${API}/members`;
export const MEMBERS_POST = `POST ${API}/members`;
export const SETTINGS_URL = `GET ${API}/settings`;

export function supplierAccount(overrides: Partial<SupplierAccount> = {}): SupplierAccount {
  return {
    id: "sup-mbarga",
    name: "Éts Mbarga",
    phone: "699124578",
    city: null,
    country: null,
    note: null,
    active: true,
    version: 1,
    balance: 223_000,
    ...overrides,
  };
}

export const MBARGA = supplierAccount();
export const MBASSI = supplierAccount({
  id: "sup-mbassi",
  name: "Mbassi Textiles",
  phone: null,
  balance: 25_000,
});
export const SETTLED_SUPPLIER = supplierAccount({ id: "sup-ok", name: "Nana Tissus", balance: 0 });

/** Arrivage Textile : un tissu au mètre, bon `ref`, du fournisseur, coût `total`. */
export function textileArrival(
  id: string,
  ref: string | null,
  date: string,
  supplierId: string,
  total: number,
  paidTotal: number,
  meters: string,
): Purchase {
  return purchase({
    id,
    number: `A-${id}`,
    invoice_ref: ref,
    purchase_date: date,
    supplier_id: supplierId,
    lines: [
      {
        article_id: "art-wax",
        quantity: meters,
        unit: "METER",
        stock_quantity: meters,
        stock_unit: "METER",
        unit_price: 2_000,
        total,
        line_total: total,
        line_total_entered: true,
        fee_share: 0,
        final_unit_cost: 2_000,
      },
    ],
    fees: [],
    article_count: 1,
    merchandise_total: total,
    fees_total: 0,
    total,
    paid: paidTotal,
    paid_total: paidTotal,
    balance: total - paidTotal,
    payment_status: total - paidTotal > 0 ? "to_pay" : "paid",
  });
}

export const ARRIVALS: Purchase[] = [
  textileArrival("p-09", "BL-2026-09", "2026-11-10", "sup-mbarga", 323_000, 100_000, "195"),
  textileArrival("p-08", "BL-2026-08", "2026-11-02", "sup-mbassi", 185_000, 160_000, "120"),
  textileArrival("p-07", null, "2026-10-20", "sup-mbarga", 70_000, 70_000, "60"),
];

export function purchasePage(items: Purchase[]): Schemas["PurchasePageResponse"] {
  const total = items.reduce((sum, item) => sum + item.total, 0);
  const paid = items.reduce((sum, item) => sum + item.paid_total, 0);
  return {
    items,
    next_cursor: null,
    first_day: "2025-11-11",
    last_day: "2026-11-11",
    totals: { count: items.length, merchandise: total, fees: 0, total, paid },
  };
}

/** Fiche d'Éts Mbarga : deux arrivages (un soldé), un paiement, reste 223 000. */
export function mbargaSheet(): Schemas["SupplierSheetResponse"] {
  return {
    supplier: MBARGA,
    first_day: "2026-11-01",
    last_day: "2026-11-11",
    totals: { count: 1, merchandise: 323_000, fees: 0, total: 323_000, paid: 100_000 },
    purchases: [],
    balance: 223_000,
    account: [
      {
        id: "p-09",
        number: "A-p-09",
        invoice_ref: "BL-2026-09",
        purchase_date: "2026-11-10",
        total: 323_000,
        paid_total: 100_000,
        balance: 223_000,
      },
      {
        id: "p-07",
        number: "A-p-07",
        invoice_ref: null,
        purchase_date: "2026-10-20",
        total: 70_000,
        paid_total: 70_000,
        balance: 0,
      },
    ],
    payments: [
      {
        id: "pay-1",
        paid_on: "2026-11-10",
        amount: 100_000,
        mode_id: "pm-cash",
        mode_name: "Espèces",
        reference: null,
        purchase_id: "p-09",
        purchase_number: "A-p-09",
        invoice_ref: "BL-2026-09",
        settlement_id: null,
        recorded_at: "2026-11-10T09:00:00Z",
      },
    ],
  };
}

export function paymentResult(
  amount: number,
  remaining: number,
): Schemas["SupplierPaymentResultResponse"] {
  return {
    payment_id: "pay-2",
    supplier_id: "sup-mbarga",
    amount,
    paid_on: "2026-11-11",
    allocations: [
      { purchase_id: "p-09", purchase_number: "A-p-09", invoice_ref: null, amount, remaining },
    ],
    remaining_balance: remaining,
  };
}

const OWNER_ID = "01890a5d-ac96-774b-bcce-b302099a8000";
const SELLER_ID = "01890a5d-ac96-774b-bcce-b302099a8010";
export const OWNER = member({
  user_id: OWNER_ID,
  name: "Aïssatou Bello",
  phone: "+237677001122",
  role: "owner",
});
export const ISSA = member({
  user_id: SELLER_ID,
  name: "Issa",
  phone: "+237690000009",
  version: 4,
});

/** Onglet Plus v2 d'une boutique Textile ; `extra` remplace des routes précises du faux serveur. */
export function openV2More(
  role: ShopRole,
  path = V2_MORE,
  extra: Record<string, Reply | Reply[]> = {},
) {
  const routes = apparelShop("textile", role);
  Object.assign(routes, extra);
  return renderApp(path, routes);
}
