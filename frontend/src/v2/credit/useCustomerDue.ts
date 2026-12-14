import { useLoad, type Load } from "../../features/stock/useLoad";
import { useCreditDeps } from "./creditDeps";

/**
 * Reste à payer du client choisi (V2) : lu dans son relevé. Un refus du serveur (compte d'un
 * client que le vendeur ne lit pas, 404) ne bloque pas le versement : le serveur garde la
 * main sur le trop-perçu (422), l'écran dit seulement que le reste est indisponible.
 */
export function useCustomerDue(shopId: string, customerId: string): Load<number> {
  const { gateway } = useCreditDeps();
  const { load } = useLoad(`v2-credit-due:${shopId}:${customerId}`, async () => {
    const statement = await gateway.statement(shopId, customerId);
    return statement.total_due;
  });
  return load;
}
