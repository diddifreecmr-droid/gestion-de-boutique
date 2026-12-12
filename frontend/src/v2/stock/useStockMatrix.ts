import { useMemo } from "react";
import { createHttpStock } from "../../core/gateways/httpStock";
import { useServices } from "../../core/services/servicesContext";
import type { StockRole } from "../../features/stock/stockRoles";
import { stockLine, type StockLine } from "../../features/stock/stockView";
import { useHomeLoad, type HomeLoad } from "../home/useHomeLoad";

export type { HomeLoad };

/**
 * `GET /stock` (toute la boutique, tri par nom) par la vraie passerelle, réduit à la vue du
 * rôle : le vendeur ne reçoit aucun coût du serveur et `stockLine` n'en recopie aucun.
 */
export function useStockMatrix(shopId: string, role: StockRole): HomeLoad<StockLine[]> {
  const services = useServices();
  const gateway = useMemo(() => createHttpStock(services), [services]);
  return useHomeLoad(`v2-stock:${shopId}:${role}`, async () => {
    const matrix = await gateway.matrix(shopId, { text: "", locationId: null, sort: "name" });
    return matrix.items.map((row) => stockLine(role, row, matrix.locations));
  });
}
