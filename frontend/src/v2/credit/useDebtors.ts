import type { ReceivableList } from "../../core/gateways/receivablesContract";
import { useHomeLoad, type HomeLoad } from "../home/useHomeLoad";
import { useCreditDeps } from "./creditDeps";
import { customerBalances, type CustomerBalance } from "./customerBalances";

export interface Debtors {
  summary: ReceivableList["summary"];
  /** Une ligne par client qui doit, reste décroissant. */
  balances: CustomerBalance[];
}

/** Liste du gérant (G0) : créances en cours de toute la boutique, regroupées par client. */
export function useDebtors(shopId: string): HomeLoad<Debtors> {
  const { gateway } = useCreditDeps();
  return useHomeLoad(`v2-credit-debtors:${shopId}`, async () => {
    const list = await gateway.list(shopId, { status: "open" });
    return { summary: list.summary, balances: customerBalances(list.items) };
  });
}
