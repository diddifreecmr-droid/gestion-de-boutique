import { addDays, businessDate } from "../../features/expenses/businessDay";
import { useHomeLoad, type HomeLoad } from "../home/useHomeLoad";
import { resolveModes, type SaleModes } from "../sale/saleCommand";
import { useMoreDeps } from "./moreDeps";
import type { SuppliersData } from "./supplierLines";

/** Fenêtre des arrivages de la liste (P1) : 12 mois, assez pour compter les non soldés. */
const ARRIVALS_DAYS = 365;

/**
 * Liste Arrivages et fournisseurs (P1) : les fournisseurs avec leur reste dû (`GET /suppliers`)
 * et les arrivages des 12 derniers mois (`GET /purchases`, première page). Relue après un
 * paiement (P4) : les restes dus se mettent à jour.
 */
export function useSuppliersData(shopId: string): HomeLoad<SuppliersData> {
  const { listSuppliers, purchasing, now } = useMoreDeps();
  return useHomeLoad(`v2-suppliers:${shopId}`, async () => {
    const today = businessDate(now());
    const [suppliers, page] = await Promise.all([
      listSuppliers(shopId),
      purchasing.list(shopId, { from: addDays(today, -ARRIVALS_DAYS), to: today }),
    ]);
    return { suppliers, purchases: page.items };
  });
}

/** Modes de paiement réduits à Espèces / Mobile Money par famille, comme à la vente. */
export function useSupplierModes(shopId: string): HomeLoad<SaleModes> {
  const { purchasing } = useMoreDeps();
  return useHomeLoad(`v2-supplier-modes:${shopId}`, async () =>
    resolveModes(await purchasing.paymentModes(shopId)),
  );
}
