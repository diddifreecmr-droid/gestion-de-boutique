/**
 * Passerelle **réelle** des ventes : routes `/api/v1/shops/{shop_id}/…` (T16a, T16b), appels
 * authentifiés par `session.authorized` (refresh unique puis rejeu). Rien n'est avalé :
 * `ApiError` et `NetworkError` remontent à l'écran. Demandes de prix : `/price-requests`
 * (création, liste, lecture, décision) ; retours : `/sales/{id}/returns`.
 */
import { capturedAtHeader } from "../api/capturedAt";
import type { AppServices } from "../services/createServices";
import type { SaleMember, SalesGateway } from "./salesContract";

const SHOP = "/api/v1/shops/{shop_id}";
const SALE = "/api/v1/shops/{shop_id}/sales/{sale_id}";
const PRICE = "/api/v1/shops/{shop_id}/price-requests/{request_id}";
const MEMBERS_CACHE = "boutique.sale-members-v1";

function readMembers(shopId: string): SaleMember[] | null {
  try {
    const all = JSON.parse(localStorage.getItem(MEMBERS_CACHE) ?? "null") as Record<string, SaleMember[]> | null;
    return all?.[shopId] ?? null;
  } catch {
    return null;
  }
}

function writeMembers(shopId: string, members: SaleMember[]): void {
  try {
    const all = JSON.parse(localStorage.getItem(MEMBERS_CACHE) ?? "null") as Record<string, SaleMember[]> | null;
    localStorage.setItem(MEMBERS_CACHE, JSON.stringify({ ...(all ?? {}), [shopId]: members }));
  } catch {
    // Cache opportuniste : le réseau reste la source de vérité.
  }
}

export function createHttpSales({ api, session, connectivity }: AppServices): SalesGateway {
  const shop = (shopId: string) => ({ shop_id: shopId });
  const one = (shopId: string, id: string) => ({ shop_id: shopId, sale_id: id });
  const request = (shopId: string, id: string) => ({ shop_id: shopId, request_id: id });
  return {
    recordSale: (shopId, command, capturedAt) => {
      const headers = { "X-Captured-At": capturedAtHeader(capturedAt) };
      return session.authorized((token) =>
        api.post(`${SHOP}/sales`, { token, params: shop(shopId), body: command, headers }),
      );
    },
    requestPriceApproval: (shopId, command) =>
      session.authorized((token) =>
        api.post(`${SHOP}/price-requests`, { token, params: shop(shopId), body: command }),
      ),
    listPriceRequests: (shopId) =>
      session.authorized((token) =>
        api.get(`${SHOP}/price-requests`, { token, params: shop(shopId) }),
      ),
    getPriceRequest: (shopId, id) =>
      session.authorized((token) => api.get(PRICE, { token, params: request(shopId, id) })),
    decidePriceRequest: (shopId, id, decision, version) =>
      session.authorized((token) =>
        api.post(`${PRICE}/decision`, {
          token,
          params: request(shopId, id),
          body: { decision, version },
        }),
      ),
    recordReturn: (shopId, id, command) =>
      session.authorized((token) =>
        api.post(`${SALE}/returns`, { token, params: one(shopId, id), body: command }),
      ),
    listReturns: (shopId, id) =>
      session.authorized((token) => api.get(`${SALE}/returns`, { token, params: one(shopId, id) })),
    searchCustomers: (shopId, query) => {
      const q = query.trim();
      if (q === "") return Promise.resolve({ items: [] });
      return session.authorized((token) =>
        api.get(`${SHOP}/customers`, { token, params: shop(shopId), query: { q } }),
      );
    },
    listSales: (shopId, filters, cursor) =>
      session.authorized((token) =>
        api.get(`${SHOP}/sales`, { token, params: shop(shopId), query: { ...filters, cursor } }),
      ),
    getSale: (shopId, id) =>
      session.authorized((token) => api.get(SALE, { token, params: one(shopId, id) })),
    cancelSale: (shopId, id, reason) =>
      session.authorized((token) =>
        api.post(`${SALE}/cancel`, {
          token,
          params: one(shopId, id),
          body: { reason, refund_payments: false },
        }),
      ),
    reportError: (shopId, id, body) =>
      session.authorized((token) =>
        api.post(`${SALE}/error-reports`, { token, params: one(shopId, id), body }),
      ),
    // Logo : chemin servi → adresse de l'API (ouverte sans jeton par `<img>`, lien signé court).
    receipt: async (shopId, id) => {
      const params = one(shopId, id);
      const served = await session.authorized((token) =>
        api.get(`${SALE}/receipt`, { token, params }),
      );
      const logo = served.header.logo_url;
      return logo === null
        ? served
        : { ...served, header: { ...served.header, logo_url: api.href(logo) } };
    },
    members: async (shopId) => {
      const cached = readMembers(shopId);
      if (!connectivity.online && cached !== null) return cached;
      const members = await session.authorized((token) =>
        api.get(`${SHOP}/members`, { token, params: shop(shopId) }),
      );
      writeMembers(shopId, members);
      return members;
    },
  };
}
