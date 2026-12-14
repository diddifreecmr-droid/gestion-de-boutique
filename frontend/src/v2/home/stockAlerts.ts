/**
 * « Stock à surveiller » de l'accueil v2 : ruptures et stock bas lus dans la matrice du gérant.
 * Stock lu par lieu (Motos) : seul compte le lieu de vente (Garoua), pas le total de tous les
 * lieux — décision client du 2026-12-14 ; Textile et Prêt-à-porter : toute la boutique.
 */
import { useMemo } from "react";
import { createHttpStock } from "../../core/gateways/httpStock";
import type { StockMatrix } from "../../core/gateways/stockContract";
import { useServices } from "../../core/services/servicesContext";
import { stockLine, type StockLine } from "../../features/stock/stockView";
import { useV2Profile } from "../profile/v2ProfileContext";
import { atPlace, defaultPlace } from "../stock/stockPlaces";
import { useHomeLoad, type HomeLoad } from "./useHomeLoad";

/** Lignes montrées au plus (ruptures d'abord) ; le reste se voit dans « Stock ». */
export const WATCH_LIMIT = 5;

export interface StockWatch {
  /** Ruptures puis stock bas, dans l'ordre de la matrice, `WATCH_LIMIT` au plus. */
  lines: StockLine[];
  /** Nombre total d'articles en rupture (tuile « Ruptures »). */
  out: number;
}

/**
 * Les articles à surveiller d'une matrice de stock du gérant ; `atSalePlace` : quantités et
 * pastilles du lieu de vente seulement (la première boutique de la matrice, Garoua).
 */
export function watchOf(matrix: StockMatrix, atSalePlace = false): StockWatch {
  const all = matrix.items.map((row) => stockLine("owner", row, matrix.locations));
  const place = defaultPlace(all);
  const lines = atSalePlace ? all.map((line) => atPlace(line, place)) : all;
  const out = lines.filter((line) => line.status === "out");
  const low = lines.filter((line) => line.status === "low");
  return { lines: [...out, ...low].slice(0, WATCH_LIMIT), out: out.length };
}

/** `GET /stock` (toute la boutique, tri par nom), réduit aux articles à surveiller. */
export function useStockWatch(shopId: string): HomeLoad<StockWatch> {
  const services = useServices();
  const gateway = useMemo(() => createHttpStock(services), [services]);
  const { stockByLocation } = useV2Profile();
  return useHomeLoad(`v2-home-stock:${shopId}`, async () =>
    watchOf(
      await gateway.matrix(shopId, { text: "", locationId: null, sort: "name" }),
      stockByLocation,
    ),
  );
}
