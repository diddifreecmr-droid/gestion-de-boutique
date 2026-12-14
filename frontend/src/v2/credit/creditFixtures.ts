/**
 * Faux serveur et données des Créances v2 (tests seulement) : boutique Textile « Mode Maroua »,
 * deux clientes qui doivent. Jour de référence : 11/11/2026.
 */
import type { CustomerSummary, Statement } from "../../core/gateways/receivablesContract";
import { apparelShop, type ShopRole } from "../../testing/apparelShop";
import { json, SHOP_A, type Reply } from "../../testing/fakeApi";
import { CUSTOMER, listing, receivable } from "../../testing/receivables";
import { renderApp } from "../../testing/renderApp";
import type { CustomerPayment } from "./creditDeps";

export const V2_CREDIT = `/v2/s/${SHOP_A}/creances`;
export const API = `/api/v1/shops/${SHOP_A}`;
export const LIST = `GET ${API}/receivables?status=open`;
export const LEGACY = `POST ${API}/receivables`;
export const search = (q: string) => `GET ${API}/customers?q=${encodeURIComponent(q)}`;
export const statementUrl = (id: string) => `GET ${API}/customers/${id}/statement`;
export const payUrl = (id: string) => `POST ${API}/customers/${id}/payments`;

export const AMINATA: CustomerSummary = {
  ...CUSTOMER,
  id: "cust-aminata",
  name: "Aminata Bello",
  phone: "+237677123456",
};
export const MOUSSA: CustomerSummary = {
  ...CUSTOMER,
  id: "cust-moussa",
  name: "Moussa Kamga",
  phone: "+237655210987",
};
const ref = (c: CustomerSummary) => ({ id: c.id, name: c.name, phone: c.phone });

/** V-000124 (Aminata) : 17 000, acompte 10 000, versé 3 000, reste 4 000 ; depuis 28 jours. */
export const V124 = receivable({
  id: "rec-124",
  sale_id: "sale-124",
  sale_number: "V-000124",
  customer: ref(AMINATA),
  sale_total: 17_000,
  paid_at_sale: 10_000,
  initial_amount: 7_000,
  total_paid: 3_000,
  remaining: 4_000,
  opened_on: "2026-10-14",
  seniority_days: 28,
  last_installment_on: "2026-11-02",
});
/** V-000131 (Aminata) : 5 000, rien versé ; depuis 6 jours. */
export const V131 = receivable({
  id: "rec-131",
  sale_id: "sale-131",
  sale_number: "V-000131",
  customer: ref(AMINATA),
  sale_total: 5_000,
  paid_at_sale: 0,
  initial_amount: 5_000,
  total_paid: 0,
  remaining: 5_000,
  opened_on: "2026-11-05",
  seniority_days: 6,
  last_installment_on: null,
  installments: [],
});
/** V-000120 (Moussa) : reste 17 000 ; depuis 58 jours. */
export const V120 = receivable({
  id: "rec-120",
  sale_id: "sale-120",
  sale_number: "V-000120",
  customer: ref(MOUSSA),
  sale_total: 20_000,
  paid_at_sale: 3_000,
  initial_amount: 17_000,
  total_paid: 0,
  remaining: 17_000,
  opened_on: "2026-09-14",
  seniority_days: 58,
  last_installment_on: null,
  installments: [],
});

export const AMINATA_DUE = 9_000;

export const AMINATA_STATEMENT: Statement = {
  customer: ref(AMINATA),
  total_due: AMINATA_DUE,
  lines: [
    {
      kind: "sale",
      on: "2026-10-14",
      receivable_id: "rec-124",
      number: "V-000124",
      amount: 17_000,
      cancelled: false,
      balance_after: 17_000,
      sale_number: "V-000124",
    },
    {
      kind: "deposit",
      on: "2026-10-14",
      receivable_id: "rec-124",
      number: null,
      amount: 10_000,
      cancelled: false,
      balance_after: 7_000,
      sale_number: "V-000124",
      collected_by: "Issa",
    },
    {
      kind: "installment",
      on: "2026-11-02",
      receivable_id: "rec-124",
      number: "R-000050",
      amount: 3_000,
      cancelled: false,
      balance_after: 4_000,
      sale_number: "V-000124",
      collected_by: "Issa",
      order_note: "robe de mariage",
    },
    {
      kind: "sale",
      on: "2026-11-05",
      receivable_id: "rec-131",
      number: "V-000131",
      amount: 5_000,
      cancelled: false,
      balance_after: 9_000,
      sale_number: "V-000131",
    },
  ],
};

/** Versement de 5 000 : V-000124 soldée (4 000), 1 000 sur V-000131 ; reste 4 000. */
export function paymentOf(orderNote: string | null): CustomerPayment {
  return {
    payment_id: "pay-1",
    amount: 5_000,
    allocations: [
      {
        receivable_id: "rec-124",
        sale_number: "V-000124",
        installment_id: "inst-87",
        number: "R-000087",
        amount: 4_000,
        remaining: 0,
      },
      {
        receivable_id: "rec-131",
        sale_number: "V-000131",
        installment_id: "inst-88",
        number: "R-000088",
        amount: 1_000,
        remaining: 4_000,
      },
    ],
    remaining_total: 4_000,
    collected_by: "Issa",
    order_note: orderNote,
  };
}

/** Routes des Créances v2 : liste, recherche, relevé et versement d'Aminata. */
export function creditRoutes(): Record<string, Reply | Reply[]> {
  return {
    [LIST]: json(200, listing([V120, V124, V131])),
    [search("Ami")]: json(200, { items: [AMINATA] }),
    [statementUrl(AMINATA.id)]: json(200, AMINATA_STATEMENT),
    [payUrl(AMINATA.id)]: (call) => {
      const body = call.body as { order_note: string | null };
      return json(201, paymentOf(body.order_note));
    },
  };
}

const SEARCH_PREFIX = `GET ${API}/customers?q=`;

/**
 * Créances v2 d'une boutique Textile ; `extra` remplace des routes précises. Les recherches
 * tapées lettre à lettre (« A », « Am ») sans route précise ne trouvent personne.
 */
export function openV2Credit(role: ShopRole, extra: Record<string, Reply | Reply[]> = {}) {
  const base = apparelShop("textile", role);
  const exact: Record<string, Reply | Reply[]> = { ...creditRoutes(), ...extra };
  const routes = new Proxy(base, {
    get(target, key): Reply | Reply[] | undefined {
      if (typeof key === "string" && key in exact) return exact[key];
      if (typeof key === "string" && key.startsWith(SEARCH_PREFIX)) {
        return () => json(200, { items: [] });
      }
      return Reflect.get(target, key) as Reply | Reply[] | undefined;
    },
  });
  return renderApp(V2_CREDIT, routes);
}
