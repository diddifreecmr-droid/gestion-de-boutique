import { useNavigate } from "react-router";
import { V2_SEGMENTS, v2Path } from "../shell/v2Paths";
import { HeroCard, HeroFigures } from "./HeroCard";
import { RecentSalesSection } from "./RecentSales";
import { useHomeSales } from "./useHomeSales";

/**
 * Accueil v2 du vendeur (parcours Accueil, Figma A0 / A0 bis) : « Bonjour », **ses** ventes du
 * jour (filtrées par le serveur), « Nouvelle vente », ses 5 dernières ventes. Ni stock à
 * surveiller ni tuiles de chiffres.
 */
export function SellerHome({ shopId }: { shopId: string }) {
  const navigate = useNavigate();
  const sales = useHomeSales(shopId, "seller");
  return (
    <>
      <HeroCard
        now={new Date()}
        onNewSale={() => void navigate(v2Path(shopId, V2_SEGMENTS.newSale))}
      >
        <HeroFigures load={sales.load} label="Mes ventes du jour" wholeShop={false} />
      </HeroCard>
      <RecentSalesSection shopId={shopId} title="Mes dernières ventes" {...sales} />
    </>
  );
}
