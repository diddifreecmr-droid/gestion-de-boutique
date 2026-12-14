/**
 * Reçu de la v2 Motos (docs/parcours/motos.md) : une moto vendue sans numéro de châssis porte
 * « Châssis non saisi » sur le reçu. Vrai seulement sous la v2 Motos ; faux par défaut, la v1
 * (qui ne saisit plus le châssis, décision du 2026-11-15) garde son reçu inchangé.
 */
import { createContext, useContext } from "react";

export const CHASSIS_NOT_ENTERED = "Châssis non saisi";

export const ChassisNoticeContext = createContext(false);

export function useChassisNotice(): boolean {
  return useContext(ChassisNoticeContext);
}
