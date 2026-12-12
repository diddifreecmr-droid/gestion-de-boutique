import { Navigate } from "react-router";
import { useActiveShop } from "../../app/shopContext";
import { V2Placeholder } from "../shell/V2Placeholder";
import { v2Path } from "../shell/v2Paths";

/** Tableau de bord v2 : réservé au gérant ; tout autre rôle revient à l'accueil v2. */
export function V2DashboardPage() {
  const { role, shopId } = useActiveShop();
  if (role !== "owner") return <Navigate to={v2Path(shopId)} replace />;
  return <V2Placeholder title="Tableau de bord" />;
}
