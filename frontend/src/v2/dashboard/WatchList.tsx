import { useId } from "react";
import { useNavigate } from "react-router";
import type { Dashboard } from "../../core/gateways/reportingContract";
import { ListCard, ListCardRow } from "../../shared/ui";
import type { Load } from "../home/useHomeLoad";
import { V2_SEGMENTS, v2Path } from "../shell/v2Paths";
import { SectionHeader } from "../ui/SectionHeader";
import {
  customersText,
  FLAGGED_ROW,
  flaggedText,
  RECEIVABLES_OFF,
  RECEIVABLES_ROW,
  STOCK_ROW,
  stockWatchText,
  SUPPLIERS_ROW,
  WATCH_TITLE,
} from "./dashboardText";
import { pendingText, suppliersLine } from "./dashboardLines";
import type { StockCounts, SupplierDue } from "./useDashboardLoads";

export interface WatchListProps {
  shopId: string;
  dashboard: Dashboard;
  stock: Load<StockCounts>;
  suppliers: Load<SupplierDue>;
  onOpenFlagged: () => void;
}

/**
 * « À regarder » (T0, D0) : ventes annulées par les vendeurs (→ T4), stock à surveiller
 * (→ Stock), à recevoir des clients (→ Créances), à payer aux fournisseurs (→ Plus,
 * fournisseurs). Chaque ligne ouvre l'écran concerné.
 */
export function WatchList({ shopId, dashboard, stock, suppliers, onOpenFlagged }: WatchListProps) {
  const id = useId();
  const navigate = useNavigate();
  const flagged = dashboard.cancel_flags;
  const receivables = dashboard.receivables;
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <SectionHeader id={id} title={WATCH_TITLE} />
      <ListCard label={WATCH_TITLE}>
        <ListCardRow
          title={FLAGGED_ROW}
          subtitle={flaggedText(flagged.count)}
          {...(flagged.count > 0 ? { amount: flagged.amount } : {})}
          onOpen={onOpenFlagged}
        />
        <ListCardRow
          title={STOCK_ROW}
          subtitle={
            stock.status === "ready"
              ? stockWatchText(stock.value.out, stock.value.low)
              : pendingText(stock)
          }
          onOpen={() => void navigate(v2Path(shopId, V2_SEGMENTS.stock))}
        />
        <ListCardRow
          title={RECEIVABLES_ROW}
          subtitle={
            receivables === null ? RECEIVABLES_OFF : customersText(receivables.debtor_count)
          }
          {...(receivables === null ? {} : { amount: receivables.total_due })}
          onOpen={() => void navigate(v2Path(shopId, V2_SEGMENTS.credit))}
        />
        <ListCardRow
          title={SUPPLIERS_ROW}
          subtitle={
            suppliers.status === "ready" ? suppliersLine(suppliers.value) : pendingText(suppliers)
          }
          {...(suppliers.status === "ready" && suppliers.value.total > 0
            ? { amount: suppliers.value.total }
            : {})}
          onOpen={() => void navigate(v2Path(shopId, V2_SEGMENTS.moreSuppliers))}
        />
      </ListCard>
    </section>
  );
}
