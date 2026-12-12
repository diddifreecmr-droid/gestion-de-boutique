import { useMemo } from "react";
import { createHttpReporting } from "../../core/gateways/httpReporting";
import type { Dashboard } from "../../core/gateways/reportingContract";
import { useServices } from "../../core/services/servicesContext";
import { useHomeLoad, type HomeLoad } from "./useHomeLoad";

/** `GET /dashboard?period=today` (gérant seul) : encaissé, créances, alertes du jour. */
export function useOwnerFigures(shopId: string): HomeLoad<Dashboard> {
  const services = useServices();
  const gateway = useMemo(() => createHttpReporting(services), [services]);
  return useHomeLoad(`v2-home-dashboard:${shopId}`, () =>
    gateway.dashboard(shopId, { period: "today" }),
  );
}
