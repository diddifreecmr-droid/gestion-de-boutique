import type { ReactNode } from "react";
import { Navigate } from "react-router";
import { useActiveShop } from "../../app/shopContext";
import { useV2Profile } from "../profile/v2ProfileContext";
import { v2Path } from "../shell/v2Paths";
import { canMoveStock } from "./transferLines";

/**
 * Écran des déplacements : profil qui en a (Motos) et gérant ou comptable ; tout autre cas
 * est renvoyé à l'accueil v2, sans page blanche ni refus du serveur.
 */
export function TransfersOnly({ children }: { children: ReactNode }) {
  const { role, shopId } = useActiveShop();
  const { transfers } = useV2Profile();
  if (!transfers || !canMoveStock(role)) return <Navigate to={v2Path(shopId)} replace />;
  return <>{children}</>;
}
