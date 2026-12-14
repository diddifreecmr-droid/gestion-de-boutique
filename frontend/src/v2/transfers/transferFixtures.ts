/**
 * Faux serveur des déplacements (tests seulement) : boutique Motos à trois lieux, deux modèles ;
 * `POST /transfers` sort le stock du départ, `…/receive` l'entre à l'arrivée, `…/cancel` le
 * rend au départ — la matrice `GET /stock` suit, comme le vrai serveur.
 */
import type { StockColumn, StockRow } from "../../core/gateways/stockContract";
import { API, HAOJUE_ID, signedIn, YAMAHA_ID } from "../../testing/catalog";
import { apiError, json, SHOP_A, type Call, type Reply } from "../../testing/fakeApi";
import { matrixUrl, stockRow } from "../../testing/stock";
import type { ReceiveInput, Transfer, TransferInput } from "./transferDeps";

type Role = "owner" | "seller" | "accountant";

export const V2_MORE = `/v2/s/${SHOP_A}/plus`;
export const V2_TRANSFERS = `${V2_MORE}/deplacements`;
export const GAROUA = "01890a5d-ac96-774b-bcce-b302099a8201";
export const BOULAI = "01890a5d-ac96-774b-bcce-b302099a8203";
export const NGAOUNDERE = "01890a5d-ac96-774b-bcce-b302099a8202";
export const TRANSFERS_URL = `GET ${API}/transfers`;
export const CREATE_URL = `POST ${API}/transfers`;
export const oneUrl = (id: string) => `GET ${API}/transfers/${id}`;
export const receiveUrl = (id: string) => `POST ${API}/transfers/${id}/receive`;
export const cancelUrl = (id: string) => `POST ${API}/transfers/${id}/cancel`;

const COLUMNS: StockColumn[] = [
  { location_id: GAROUA, name: "Garoua", kind: "shop", is_point_of_sale: true },
  { location_id: BOULAI, name: "Garoua-Boulaï", kind: "warehouse", is_point_of_sale: false },
  { location_id: NGAOUNDERE, name: "Ngaoundéré", kind: "warehouse", is_point_of_sale: false },
];
const NAMES: Record<string, string> = { [HAOJUE_ID]: "Haojue HJ125", [YAMAHA_ID]: "Haojue KA150" };
const placeName = (id: string) => COLUMNS.find((c) => c.location_id === id)?.name ?? "?";

/** Déplacement servi (`TransferResponse`) ; par défaut 3 HJ125 Garoua-Boulaï → Garoua. */
export function transfer(overrides: Partial<Transfer> = {}): Transfer {
  return {
    id: "01890a5d-ac96-774b-bcce-b302099a8901",
    number: "T-000012",
    version: 1,
    status: "in_transit",
    from_location: { id: BOULAI, name: "Garoua-Boulaï" },
    to_location: { id: GAROUA, name: "Garoua" },
    note: "camion de Moussa",
    author_id: "01890a5d-ac96-774b-bcce-b302099a8000",
    created_at: "2026-12-14T08:00:00Z",
    received_at: null,
    cancelled_at: null,
    total_sent: "3",
    total_received: "0",
    total_remaining: "3",
    can_cancel: true,
    lines: [
      {
        article_id: HAOJUE_ID,
        display_name: "Haojue HJ125",
        stock_unit: "UNIT",
        sent: "3",
        received: "0",
        remaining: "3",
      },
    ],
    ...overrides,
  };
}

export interface TransferServer {
  routes: Record<string, Reply | Reply[]>;
  transfers: Transfer[];
  /** Stock vendable par modèle puis par lieu. */
  stock: Record<string, Record<string, number>>;
  bodies: unknown[];
}

export function transferServer(role: Role, seeded: Transfer[] = []): TransferServer {
  const server: TransferServer = {
    routes: {},
    transfers: [...seeded],
    stock: {
      [HAOJUE_ID]: { [GAROUA]: 4, [BOULAI]: 12, [NGAOUNDERE]: 0 },
      [YAMAHA_ID]: { [GAROUA]: 0, [BOULAI]: 8, [NGAOUNDERE]: 1 },
    },
    bodies: [],
  };
  const move = (articleId: string, place: string, delta: number) => {
    const row = server.stock[articleId];
    if (row === undefined) throw new Error(`Faux serveur : modèle ${articleId} inconnu`);
    row[place] = (row[place] ?? 0) + delta;
  };
  const replace = (next: Transfer) => {
    server.transfers = server.transfers.map((t) => (t.id === next.id ? next : t));
    return json(200, next);
  };
  const find = (id: string) => {
    const found = server.transfers.find((t) => t.id === id);
    if (found === undefined) throw new Error(`Faux serveur : déplacement ${id} inconnu`);
    return found;
  };
  const create = (call: Call) => {
    const body = call.body as TransferInput;
    server.bodies.push(body);
    for (const line of body.lines) {
      const have = server.stock[line.article_id]?.[body.from_location_id] ?? 0;
      if (Number(line.quantity) > have) {
        return apiError(422, "STOCK_INSUFFICIENT", "Stock insuffisant au lieu de départ");
      }
    }
    for (const line of body.lines)
      move(line.article_id, body.from_location_id, -Number(line.quantity));
    const total = String(body.lines.reduce((sum, l) => sum + Number(l.quantity), 0));
    const created = transfer({
      id: body.id ?? "new",
      number: `T-${String(server.transfers.length + 1).padStart(6, "0")}`,
      from_location: { id: body.from_location_id, name: placeName(body.from_location_id) },
      to_location: { id: body.to_location_id, name: placeName(body.to_location_id) },
      note: body.note ?? null,
      total_sent: total,
      total_remaining: total,
      lines: body.lines.map((l) => ({
        article_id: l.article_id,
        display_name: NAMES[l.article_id] ?? "?",
        stock_unit: "UNIT",
        sent: String(Number(l.quantity)),
        received: "0",
        remaining: String(Number(l.quantity)),
      })),
    });
    server.transfers = [created, ...server.transfers];
    return json(201, created);
  };
  const receive = (id: string) => (call: Call) => {
    const body = call.body as ReceiveInput;
    server.bodies.push(body);
    const current = find(id);
    const got = new Map(body.lines.map((l) => [l.article_id, Number(l.quantity)]));
    const lines = current.lines.map((line) => {
      const count = got.get(line.article_id) ?? 0;
      move(line.article_id, current.to_location.id, count);
      const received = Number(line.received) + count;
      return {
        ...line,
        received: String(received),
        remaining: String(Number(line.sent) - received),
      };
    });
    const remaining = lines.reduce((sum, l) => sum + Number(l.remaining), 0);
    const status = remaining === 0 ? "received" : "partially_received";
    const total = String(Number(current.total_sent) - remaining);
    return replace({ ...current, lines, status, version: current.version + 1, can_cancel: false,
      total_received: total, total_remaining: String(remaining) }); // prettier-ignore
  };
  const cancel = (id: string) => (call: Call) => {
    server.bodies.push(call.body);
    const current = find(id);
    for (const line of current.lines)
      move(line.article_id, current.from_location.id, Number(line.sent));
    return replace({
      ...current,
      status: "cancelled",
      version: current.version + 1,
      can_cancel: false,
    });
  };
  const matrix = (): Reply => () => json(200, { locations: COLUMNS, items: rows() });
  const rows = (): StockRow[] =>
    Object.entries(server.stock).map(([articleId, cells]) =>
      stockRow(role, {
        article_id: articleId,
        display_name: NAMES[articleId] ?? "?",
        cells: COLUMNS.map((c) => ({
          location_id: c.location_id,
          sellable: String(cells[c.location_id] ?? 0),
          damaged: "0",
        })),
        total: String(Object.values(cells).reduce((a, b) => a + b, 0)),
        stock_status: "ok",
      }),
    );
  server.routes = new Proxy(
    { ...signedIn(role), [matrixUrl()]: matrix() },
    {
      get(target, key) {
        if (typeof key !== "string" || key in target) return Reflect.get(target, key) as unknown;
        if (key === TRANSFERS_URL) return () => json(200, { items: server.transfers });
        if (key === CREATE_URL) return create;
        const id = /\/transfers\/([^/]+)/.exec(key)?.[1];
        if (id === undefined) return undefined;
        if (key === oneUrl(id)) return () => json(200, find(id));
        if (key === receiveUrl(id)) return receive(id);
        if (key === cancelUrl(id)) return cancel(id);
        return undefined;
      },
    },
  );
  return server;
}
