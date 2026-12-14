import { useGateways } from "../../core/gateways/gateways";
import { useSignedIn } from "../../core/services/servicesContext";
import type { SalePage } from "../../core/gateways/salesContract";
import type { HomeRole } from "../home/homeSales";
import { useHomeLoad, type HomeLoad, type Load } from "../home/useHomeLoad";
import { useV2SalesApi } from "./salesApi";
import { loadDayPage, type DayQuery } from "./salesDay";
import { loadSaleRefsV2, type SaleRefsV2 } from "./salesRefs";

/** Modes et vendeurs de la boutique, une fois par écran. */
export function useSaleRefs(shopId: string, role: HomeRole): HomeLoad<SaleRefsV2> {
  const gateways = useGateways();
  const { userId } = useSignedIn();
  return useHomeLoad(`v2-sale-refs:${shopId}:${role}`, () =>
    loadSaleRefsV2(gateways, shopId, { role, userId }),
  );
}

/** Page des ventes du jour choisi (ou des signalées), relue à chaque changement de jour. */
export function useSalesDay(shopId: string, query: DayQuery): HomeLoad<SalePage> {
  const { sales } = useGateways();
  const v2 = useV2SalesApi();
  const key = `v2-sales-day:${shopId}:${query.day}:${String(query.flaggedOnly)}`;
  return useHomeLoad(key, () => loadDayPage({ sales, v2 }, shopId, query));
}

/**
 * Recherche d'une vente (Motos, gérant) : `GET /sales?q=` — numéro ou châssis, toutes dates ;
 * `query` déjà stabilisée et non vide (l'écran n'appelle ce hook qu'en recherchant).
 */
export function useSalesSearch(shopId: string, query: string): HomeLoad<SalePage> {
  const { sales } = useGateways();
  const q = query.trim();
  if (q === "") throw new Error("useSalesSearch : recherche vide");
  return useHomeLoad(`v2-sales-search:${shopId}:${q}`, () => sales.listSales(shopId, { q }, null));
}

/**
 * Deux lectures réunies : prêtes ensemble, sinon l'état le plus parlant (une coupure ou un
 * refus l'emporte sur une lecture en cours).
 */
export function bothReady<A, B>(a: Load<A>, b: Load<B>): Load<[A, B]> {
  if (a.status === "ready" && b.status === "ready") {
    return { status: "ready", value: [a.value, b.value] };
  }
  if (a.status === "failed") return a;
  if (b.status === "failed") return b;
  if (a.status === "offline" || b.status === "offline") return { status: "offline" };
  return { status: "loading" };
}
