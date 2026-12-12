import { useActiveShop } from "../../app/shopContext";
import { EmptyState } from "../../shared/ui";
import { OwnerHome } from "./OwnerHome";
import { SellerHome } from "./SellerHome";

/** Un rôle sans accueil v2 (comptable, chauffeur) : phrase claire, jamais une page blanche. */
export const NO_HOME_FOR_ROLE =
  "L'accueil v2 est réservé au gérant et au vendeur. Utilisez l'accueil habituel de la boutique.";

/**
 * Accueil v2 (docs/parcours/accueil.md) : l'écran du rôle, sous la coquille v2. Le titre
 * « Accueil » reste pour les lecteurs d'écran ; la carte « Bonjour » tient lieu de titre visuel.
 */
export function V2HomePage() {
  const { shopId, role } = useActiveShop();
  return (
    <>
      <h1 className="sr-only">Accueil</h1>
      {role === "owner" ? (
        <OwnerHome shopId={shopId} />
      ) : role === "seller" ? (
        <SellerHome shopId={shopId} />
      ) : (
        <EmptyState message={NO_HOME_FOR_ROLE} />
      )}
    </>
  );
}
