import type { ReactNode } from "react";
import { Navigate } from "react-router";
import { useActiveShop } from "../../app/shopContext";
import { v2Path } from "../shell/v2Paths";

/**
 * Écran du Plus réservé au gérant (fournisseurs, dépenses, réglages) : tout autre rôle est
 * renvoyé à l'accueil v2, sans page blanche ni erreur serveur (parcours Plus, P0 bis).
 */
export function OwnerOnly({ children }: { children: ReactNode }) {
  const { role, shopId } = useActiveShop();
  if (role !== "owner") return <Navigate to={v2Path(shopId)} replace />;
  return <>{children}</>;
}
