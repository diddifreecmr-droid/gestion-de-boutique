/**
 * Routes des ventes propres à la v2 (spec v2 § 6), absentes de la passerelle v1 : la liste des
 * ventes **signalées** (`GET /sales?flagged=true`, gérant) et le signalement d'annulation
 * (`POST /sales/{id}/cancel-flag`, vendeur sur ses ventes, gérant sur toutes). Même client
 * d'API et même session que la v1 : `ApiError` et `NetworkError` remontent à l'écran.
 */
import { useMemo } from "react";
import type { SalePage, SaleResult } from "../../core/gateways/salesContract";
import type { AppServices } from "../../core/services/createServices";
import { useServices } from "../../core/services/servicesContext";

const SALES = "/api/v1/shops/{shop_id}/sales";
const CANCEL_FLAG = "/api/v1/shops/{shop_id}/sales/{sale_id}/cancel-flag";

export interface V2SalesApi {
  /** Ventes signalées annulées du jour `day` (gérant). */
  listFlagged(shopId: string, day: string): Promise<SalePage>;
  /** Marque la vente « Annulée » (motif facultatif) ; la vente mise à jour est renvoyée. */
  flagCancel(shopId: string, saleId: string, reason: string | null): Promise<SaleResult>;
}

export function createV2SalesApi({ api, session }: AppServices): V2SalesApi {
  return {
    listFlagged: (shopId, day) => {
      if (day === "") throw new Error("listFlagged : jour vide");
      return session.authorized((token) =>
        api.get(SALES, {
          token,
          params: { shop_id: shopId },
          query: { from: day, to: day, flagged: true },
        }),
      );
    },
    flagCancel: (shopId, saleId, reason) =>
      session.authorized((token) =>
        api.post(CANCEL_FLAG, {
          token,
          params: { shop_id: shopId, sale_id: saleId },
          body: { reason },
        }),
      ),
  };
}

/** Routes v2 des ventes, sur les services de l'application. */
export function useV2SalesApi(): V2SalesApi {
  const services = useServices();
  return useMemo(() => createV2SalesApi(services), [services]);
}
