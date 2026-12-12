/** « Stock à surveiller » de l'accueil v2 : ruptures et stock bas lus dans la matrice du gérant. */
import { useMemo } from "react";
import { createHttpStock } from "../../core/gateways/httpStock";
import type { StockMatrix } from "../../core/gateways/stockContract";
import { useServices } from "../../core/services/servicesContext";
import { stockLine, type StockLine } from "../../features/stock/stockView";
import { useHomeLoad, type HomeLoad } from "./useHomeLoad";

/** Lignes montrées au plus (ruptures d'abord) ; le reste se voit dans « Stock ». */
export const WATCH_LIMIT = 5;

export interface StockWatch {
  /** Ruptures puis stock bas, dans l'ordre de la matrice, `WATCH_LIMIT` au plus. */
  lines: StockLine[];
  /** Nombre total d'articles en rupture (tuile « Ruptures »). */
  out: number;
}

/** Les articles à surveiller d'une matrice de stock du gérant. */
export function watchOf(matrix: StockMatrix): StockWatch {
  const lines = matrix.items.map((row) => stockLine("owner", row, matrix.locations));
  const out = lines.filter((line) => line.status === "out");
  const low = lines.filter((line) => line.status === "low");
  return { lines: [...out, ...low].slice(0, WATCH_LIMIT), out: out.length };
}

/** `GET /stock` (toute la boutique, tri par nom), réduit aux articles à surveiller. */
export function useStockWatch(shopId: string): HomeLoad<StockWatch> {
  const services = useServices();
  const gateway = useMemo(() => createHttpStock(services), [services]);
  return useHomeLoad(`v2-home-stock:${shopId}`, async () =>
    watchOf(await gateway.matrix(shopId, { text: "", locationId: null, sort: "name" })),
  );
}
