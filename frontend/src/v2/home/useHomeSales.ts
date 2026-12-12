import { useMemo } from "react";
import { createHttpCatalog } from "../../core/gateways/httpCatalog";
import { createHttpSales } from "../../core/gateways/httpSales";
import { useServices } from "../../core/services/servicesContext";
import { loadHomeSales, type HomeRole, type HomeSales } from "./homeSales";
import { useHomeLoad, type HomeLoad } from "./useHomeLoad";

/** Ventes du jour de l'accueil v2, par les vraies passerelles de l'application. */
export function useHomeSales(shopId: string, role: HomeRole): HomeLoad<HomeSales> {
  const services = useServices();
  const gateways = useMemo(
    () => ({ sales: createHttpSales(services), catalog: createHttpCatalog(services) }),
    [services],
  );
  return useHomeLoad(`v2-home-sales:${shopId}:${role}`, () =>
    loadHomeSales(gateways, shopId, role),
  );
}
