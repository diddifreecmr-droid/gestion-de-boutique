import { useMemo } from "react";
import { Outlet } from "react-router";
import { useActiveShop } from "../../app/shopContext";
import { ShopAdminContext } from "../../core/gateways/httpShopAdmin";
import { useServices } from "../../core/services/servicesContext";
import { EmptyState } from "../../shared/ui";
import { useV2Profile } from "../profile/v2ProfileContext";
import { createMoreDeps, MoreContext } from "./moreDeps";
import { MORE_TITLE, NO_MORE_FOR_ROLE } from "./moreText";

/**
 * Plus v2 (docs/parcours/plus.md) : la coquille des écrans de l'onglet (tuiles, fournisseurs,
 * dépenses, réglages, compte — `moreRoutes`). Fournit les passerelles une fois pour toutes ;
 * la section « Logo » réutilise le réglage v1, d'où `ShopAdminContext`. Un autre rôle que
 * gérant ou vendeur (chauffeur ; comptable hors Motos) : phrase claire, jamais une page blanche.
 * Le comptable Motos y trouve « Déplacements » (deplacements.md).
 */
export function V2MorePage() {
  const active = useActiveShop();
  const services = useServices();
  const deps = useMemo(() => createMoreDeps(services), [services]);
  const { transfers } = useV2Profile();
  const allowed =
    active.role === "owner" ||
    active.role === "seller" ||
    (active.role === "accountant" && transfers);
  if (!allowed) {
    return (
      <>
        <h1 className="m-0 text-title font-bold text-text">{MORE_TITLE}</h1>
        <EmptyState message={NO_MORE_FOR_ROLE} />
      </>
    );
  }
  return (
    <MoreContext.Provider value={deps}>
      <ShopAdminContext.Provider value={deps.admin}>
        <Outlet context={active} />
      </ShopAdminContext.Provider>
    </MoreContext.Provider>
  );
}
