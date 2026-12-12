import { useNavigate } from "react-router";
import { V2_SEGMENTS, v2Path } from "../shell/v2Paths";
import { HeroCard, HeroFigures } from "./HeroCard";
import { DashboardRow, StatTiles } from "./OwnerFigures";
import { RecentSalesSection } from "./RecentSales";
import { useStockWatch } from "./stockAlerts";
import { StockWatchSection } from "./StockWatch";
import { useHomeSales } from "./useHomeSales";
import { useOwnerFigures } from "./useOwnerFigures";

/**
 * Accueil v2 du gérant (parcours Accueil, Figma A1) : ventes du jour de toute la boutique,
 * « Nouvelle vente », ligne « Tableau de bord », dernières ventes (tous les vendeurs), stock à
 * surveiller, puis — en bas de page — les tuiles Encaissé, À recevoir, Ruptures. Chaque bloc
 * se lit à part : un bloc en panne n'efface pas les autres.
 */
export function OwnerHome({ shopId }: { shopId: string }) {
  const navigate = useNavigate();
  const sales = useHomeSales(shopId, "owner");
  const figures = useOwnerFigures(shopId);
  const stock = useStockWatch(shopId);
  return (
    <>
      <HeroCard
        now={new Date()}
        onNewSale={() => void navigate(v2Path(shopId, V2_SEGMENTS.newSale))}
      >
        <HeroFigures load={sales.load} label="Ventes du jour" wholeShop />
      </HeroCard>
      <DashboardRow shopId={shopId} load={figures.load} />
      <RecentSalesSection shopId={shopId} title="Dernières ventes" {...sales} />
      <StockWatchSection shopId={shopId} {...stock} />
      <StatTiles figures={figures} stock={stock.load} />
    </>
  );
}
