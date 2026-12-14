import { useLoad } from "../../features/stock/useLoad";
import type { HomeLoad } from "../home/useHomeLoad";
import { resolveModes, type SaleModes } from "../sale/saleCommand";
import { useCreditDeps } from "./creditDeps";

export type { SaleModes };

/**
 * Modes de paiement de la boutique, réduits aux deux choix du versement (Espèces, Mobile
 * Money) par famille, comme à la vente (`resolveModes`). Sans mode espèces : erreur explicite.
 * Lus une fois : une coupure **pendant** la saisie ne retire pas le formulaire (la saisie reste).
 */
export function useCreditModes(shopId: string): HomeLoad<SaleModes> {
  const { gateway } = useCreditDeps();
  const { load, retry } = useLoad(`v2-credit-modes:${shopId}`, async () =>
    resolveModes(await gateway.paymentModes(shopId)),
  );
  return { load, retry };
}
