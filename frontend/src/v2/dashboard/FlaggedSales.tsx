import { useNavigate } from "react-router";
import type { Dashboard } from "../../core/gateways/reportingContract";
import { saleLink } from "../../features/sales/salesNav";
import { EmptyState, ListCard, ListCardRow } from "../../shared/ui";
import { saleTitle } from "../home/homeText";
import { useHomeLoad } from "../home/useHomeLoad";
import { V2_SEGMENTS, v2Path } from "../shell/v2Paths";
import { useDashboardDeps } from "./dashboardDeps";
import type { DashboardNav } from "./dashboardNav";
import { FLAGGED_TITLE, flaggedBy, flaggedText, NO_FLAGGED } from "./dashboardText";
import { DetailScreen, TotalCard } from "./DetailParts";
import { loadSoldSales, type SoldSale } from "./soldSales";

function FlaggedRow({ shopId, sale }: { shopId: string; sale: SoldSale }) {
  const navigate = useNavigate();
  if (sale.flag === null) {
    throw new Error(`Vente ${sale.number} servie sans signalement dans « Ventes annulées »`);
  }
  return (
    <ListCardRow
      title={saleTitle(sale.number, sale.soldAt)}
      subtitle={`${flaggedBy(sale.flag.by, sale.flag.at, sale.flag.reason)} · ${sale.summary}`}
      amount={sale.total}
      onOpen={() => void navigate(`${v2Path(shopId, V2_SEGMENTS.sales)}${saleLink(sale.id)}`)}
    />
  );
}

export interface FlaggedSalesProps {
  shopId: string;
  dashboard: Dashboard;
  nav: DashboardNav;
}

/**
 * Ventes annulées (T4) : les ventes marquées « Annulée » par les vendeurs sur la période —
 * qui, quand, combien. Toucher une vente ouvre sa fiche (écran Ventes v2). La suite à donner
 * reste à décider (docs/parcours/ventes.md).
 */
export function FlaggedSales({ shopId, dashboard, nav }: FlaggedSalesProps) {
  const { sales, flaggedSales } = useDashboardDeps();
  const { first_day: from, last_day: to } = dashboard.period;
  const load = useHomeLoad(`v2-dashboard-flagged:${shopId}:${from}:${to}`, () =>
    loadSoldSales(sales, shopId, (cursor) => flaggedSales(shopId, from, to, cursor)),
  );
  const { count, amount } = dashboard.cancel_flags;
  return (
    <DetailScreen title={FLAGGED_TITLE} onBack={nav.close} load={load}>
      {(items) => (
        <>
          <TotalCard label={FLAGGED_TITLE} rows={[{ label: flaggedText(count), amount }]} />
          {items.length === 0 ? (
            <EmptyState message={NO_FLAGGED} />
          ) : (
            <ListCard label={FLAGGED_TITLE}>
              {items.map((sale) => (
                <FlaggedRow key={sale.id} shopId={shopId} sale={sale} />
              ))}
            </ListCard>
          )}
        </>
      )}
    </DetailScreen>
  );
}
