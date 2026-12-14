import { useHomeLoad, type HomeLoad } from "../home/useHomeLoad";
import { useTransferDeps, type Transfer } from "./transferDeps";

/** Liste des déplacements (`GET /transfers`), relue à chaque ouverture et sur « Réessayer ». */
export function useTransferList(shopId: string): HomeLoad<Transfer[]> {
  const { list } = useTransferDeps();
  return useHomeLoad(`v2-transfers:${shopId}`, () => list(shopId));
}

/** Un déplacement (`GET /transfers/{id}`). */
export function useTransfer(shopId: string, transferId: string): HomeLoad<Transfer> {
  const { get } = useTransferDeps();
  return useHomeLoad(`v2-transfer:${shopId}:${transferId}`, () => get(shopId, transferId));
}
