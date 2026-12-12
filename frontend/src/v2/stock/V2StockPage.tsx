import { useActiveShop } from "../../app/shopContext";
import { EmptyState } from "../../shared/ui";
import { StockScreen } from "./StockScreen";

/** Un rôle sans écran Stock v2 (comptable, chauffeur) : phrase claire, jamais une page blanche. */
export const NO_STOCK_FOR_ROLE =
  "L'écran Stock v2 est réservé au gérant et au vendeur. Utilisez l'écran Stock habituel de la boutique.";

/** Stock v2 (docs/parcours/stock.md) : l'écran du rôle, sous la coquille v2. */
export function V2StockPage() {
  const { shopId, role } = useActiveShop();
  if (role !== "owner" && role !== "seller") {
    return (
      <>
        <h1 className="m-0 text-title font-bold text-text">Stock</h1>
        <EmptyState message={NO_STOCK_FOR_ROLE} />
      </>
    );
  }
  return <StockScreen shopId={shopId} role={role} />;
}
