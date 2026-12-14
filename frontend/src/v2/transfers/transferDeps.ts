/**
 * Passerelle des déplacements de stock (Motos v2 M4, docs/parcours/deplacements.md) : les
 * routes `/shops/{id}/transfers` du contrat. Rien n'est avalé : `ApiError` et `NetworkError`
 * remontent à l'écran, qui les dit.
 */
import { createContext, useContext } from "react";
import type { components } from "../../core/api/schema.gen";
import type { AppServices } from "../../core/services/createServices";

type Schemas = components["schemas"];

export type Transfer = Schemas["TransferResponse"];
export type TransferLine = Schemas["TransferLineResponse"];
export type TransferStatus = Transfer["status"];
export type TransferInput = Schemas["TransferCreateRequest"];
export type ReceiveInput = Schemas["TransferReceiveRequest"];

const LIST = "/api/v1/shops/{shop_id}/transfers";
const ONE = "/api/v1/shops/{shop_id}/transfers/{transfer_id}";
const RECEIVE = "/api/v1/shops/{shop_id}/transfers/{transfer_id}/receive";
const CANCEL = "/api/v1/shops/{shop_id}/transfers/{transfer_id}/cancel";

export interface TransferDeps {
  list: (shopId: string) => Promise<Transfer[]>;
  get: (shopId: string, transferId: string) => Promise<Transfer>;
  create: (shopId: string, body: TransferInput) => Promise<Transfer>;
  receive: (shopId: string, transferId: string, body: ReceiveInput) => Promise<Transfer>;
  cancel: (shopId: string, transferId: string, version: number) => Promise<Transfer>;
}

export function createTransferDeps({ api, session }: AppServices): TransferDeps {
  const ids = (shopId: string, transferId: string) => ({
    shop_id: shopId,
    transfer_id: transferId,
  });
  return {
    list: async (shopId) => {
      const found = await session.authorized((token) =>
        api.get(LIST, { token, params: { shop_id: shopId } }),
      );
      return found.items;
    },
    get: (shopId, transferId) =>
      session.authorized((token) => api.get(ONE, { token, params: ids(shopId, transferId) })),
    create: (shopId, body) =>
      session.authorized((token) => api.post(LIST, { token, params: { shop_id: shopId }, body })),
    receive: (shopId, transferId, body) =>
      session.authorized((token) =>
        api.post(RECEIVE, { token, params: ids(shopId, transferId), body }),
      ),
    cancel: (shopId, transferId, version) =>
      session.authorized((token) =>
        api.post(CANCEL, { token, params: ids(shopId, transferId), body: { version } }),
      ),
  };
}

export const TransferContext = createContext<TransferDeps | null>(null);

/** Hors d'un fournisseur, c'est une erreur de câblage (fail-fast). */
export function useTransferDeps(): TransferDeps {
  const deps = useContext(TransferContext);
  if (deps === null) throw new Error("useTransferDeps doit être appelé sous TransferContext");
  return deps;
}
