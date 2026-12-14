import { useId } from "react";
import type { PeriodQuery } from "../../core/gateways/reportingContract";
import { FIGURES_OFFLINE } from "../../features/dashboard/FiguresOffline";
import { EmptyState, ListCard, ListCardRow } from "../../shared/ui";
import { HomePending } from "../home/HomePending";
import { amountText } from "../profile/amounts";
import { nounCount } from "../profile/v2Profile";
import { useV2Profile } from "../profile/v2ProfileContext";
import { noItemSold, topItemsTitle } from "../profile/v2Words";
import { SectionHeader } from "../ui/SectionHeader";
import {
  DETAIL_FAILED,
  DETAIL_LOADING,
  NO_SELLER,
  salesText,
  SELLERS_TITLE,
} from "./dashboardText";
import { useSellers, useTopFabrics } from "./useDashboardLoads";

export interface DesktopBlockProps {
  shopId: string;
  query: PeriodQuery;
}

/** « Ventes par vendeur » (D0) : nom, nombre de ventes, montant vendu. */
export function SellersBlock({ shopId, query }: DesktopBlockProps) {
  const id = useId();
  const { load, retry } = useSellers(shopId, query);
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <SectionHeader id={id} title={SELLERS_TITLE} />
      {load.status !== "ready" ? (
        <HomePending
          load={load}
          retry={retry}
          label={DETAIL_LOADING}
          offlineMessage={FIGURES_OFFLINE}
          failedMessage={DETAIL_FAILED}
        />
      ) : load.value.sellers.length === 0 ? (
        <EmptyState message={NO_SELLER} />
      ) : (
        <ListCard label={SELLERS_TITLE}>
          {load.value.sellers.map((seller) => (
            <ListCardRow
              key={seller.user_id}
              title={seller.name}
              subtitle={salesText(seller.sales_count)}
              amount={seller.sold}
            />
          ))}
        </ListCard>
      )}
    </section>
  );
}

/**
 * « Tissus les plus vendus » (D0 ; « Articles … » en Prêt-à-porter) : nom, couleurs (ou
 * références) et quantité, montant vendu.
 */
export function TopFabricsBlock({ shopId, query }: DesktopBlockProps) {
  const id = useId();
  const profile = useV2Profile();
  const title = topItemsTitle(profile);
  const { load, retry } = useTopFabrics(shopId, query);
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <SectionHeader id={id} title={title} />
      {load.status !== "ready" ? (
        <HomePending
          load={load}
          retry={retry}
          label={DETAIL_LOADING}
          offlineMessage={FIGURES_OFFLINE}
          failedMessage={DETAIL_FAILED}
        />
      ) : load.value.items.length === 0 ? (
        <EmptyState message={noItemSold(profile)} />
      ) : (
        <ListCard label={title}>
          {load.value.items.map((item) => (
            <ListCardRow
              key={item.article_id ?? item.fabric ?? item.name}
              title={item.name}
              subtitle={`${nounCount(item.colors, profile.variant)} · ${amountText(item.quantity, item.stock_unit)}`}
              amount={item.sold}
            />
          ))}
        </ListCard>
      )}
    </section>
  );
}
