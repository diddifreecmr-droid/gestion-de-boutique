import { useNavigate } from "react-router";
import type { Dashboard } from "../../core/gateways/reportingContract";
import { saleLink } from "../../features/sales/salesNav";
import { Badge, EmptyState, ListCard, ListCardRow, SegmentedControl } from "../../shared/ui";
import { saleTitle } from "../home/homeText";
import { useHomeLoad } from "../home/useHomeLoad";
import { V2_SEGMENTS, v2Path } from "../shell/v2Paths";
import { useDashboardDeps } from "./dashboardDeps";
import type { DashboardNav } from "./dashboardNav";
import {
  BY_SALE,
  BY_SELLER,
  FLAGGED_BADGE,
  GROUP_LABEL,
  NO_SALE,
  NO_SELLER,
  salesText,
  SOLD,
  SOLD_DETAIL_TITLE,
} from "./dashboardText";
import { DetailScreen, TotalCard } from "./DetailParts";
import { loadSoldSales, type SoldSale } from "./soldSales";
import { useSellers } from "./useDashboardLoads";

const GROUPS = [
  { value: "sale", label: BY_SALE },
  { value: "seller", label: BY_SELLER },
] as const;

function SaleRow({ shopId, sale }: { shopId: string; sale: SoldSale }) {
  const navigate = useNavigate();
  const struck = sale.cancelled || sale.flag !== null;
  return (
    <ListCardRow
      title={saleTitle(sale.number, sale.soldAt)}
      subtitle={`${sale.summary} · ${sale.seller}`}
      amount={sale.total}
      cancelled={struck}
      {...(struck ? { badge: <Badge status="danger">{FLAGGED_BADGE}</Badge> } : {})}
      onOpen={() => void navigate(`${v2Path(shopId, V2_SEGMENTS.sales)}${saleLink(sale.id)}`)}
    />
  );
}

function BySale({ shopId, dashboard, nav }: SoldDetailProps) {
  const { sales } = useDashboardDeps();
  const { first_day: from, last_day: to } = dashboard.period;
  const load = useHomeLoad(`v2-dashboard-sold:${shopId}:${from}:${to}`, () =>
    loadSoldSales(sales, shopId, (cursor) => sales.listSales(shopId, { from, to }, cursor)),
  );
  return (
    <DetailScreen
      title={SOLD_DETAIL_TITLE}
      onBack={nav.close}
      load={load}
      header={<Group nav={nav} />}
    >
      {(items) => (
        <>
          <TotalCard
            label={SOLD}
            rows={[
              {
                label: salesText(dashboard.summary.sales_count.value),
                amount: dashboard.summary.sales.value,
              },
            ]}
          />
          {items.length === 0 ? (
            <EmptyState message={NO_SALE} />
          ) : (
            <ListCard label={BY_SALE}>
              {items.map((sale) => (
                <SaleRow key={sale.id} shopId={shopId} sale={sale} />
              ))}
            </ListCard>
          )}
        </>
      )}
    </DetailScreen>
  );
}

function BySeller({ shopId, nav, query }: SoldDetailProps) {
  const load = useSellers(shopId, query);
  return (
    <DetailScreen
      title={SOLD_DETAIL_TITLE}
      onBack={nav.close}
      load={load}
      header={<Group nav={nav} />}
    >
      {(report) => (
        <>
          <TotalCard
            label={SOLD}
            rows={[{ label: salesText(report.totals.sales_count), amount: report.totals.sold }]}
          />
          {report.sellers.length === 0 ? (
            <EmptyState message={NO_SELLER} />
          ) : (
            <ListCard label={BY_SELLER}>
              {report.sellers.map((seller) => (
                <ListCardRow
                  key={seller.user_id}
                  title={seller.name}
                  subtitle={salesText(seller.sales_count)}
                  amount={seller.sold}
                />
              ))}
            </ListCard>
          )}
        </>
      )}
    </DetailScreen>
  );
}

function Group({ nav }: { nav: DashboardNav }) {
  return (
    <SegmentedControl
      label={GROUP_LABEL}
      options={GROUPS}
      value={nav.group}
      onChange={nav.regroup}
    />
  );
}

export interface SoldDetailProps {
  shopId: string;
  dashboard: Dashboard;
  query: Parameters<typeof useSellers>[1];
  nav: DashboardNav;
}

/**
 * Détail de « Vendu » (T2) : les ventes de la période, « Par vente » (chaque vente, son
 * vendeur) ou « Par vendeur » (T2 bis, l'écran caché : nombre de ventes et montant de chacun).
 */
export function SoldDetail(props: SoldDetailProps) {
  return props.nav.group === "seller" ? <BySeller {...props} /> : <BySale {...props} />;
}
