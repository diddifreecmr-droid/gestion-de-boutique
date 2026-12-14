import type { FabricMargin, PeriodQuery } from "../../core/gateways/reportingContract";
import { EmptyState } from "../../shared/ui";
import { amountText } from "../profile/amounts";
import { nounCount } from "../profile/v2Profile";
import { useV2Profile } from "../profile/v2ProfileContext";
import { marginByItem, measureUnit } from "../profile/v2Words";
import type { DashboardNav } from "./dashboardNav";
import { COST, MARGIN, NO_MARGIN, SOLD } from "./dashboardText";
import { DetailScreen, FigureTriplet, TotalCard, type MoneyRow } from "./DetailParts";
import { useMargins } from "./useDashboardLoads";

function figureRows(figures: FabricMargin["figures"]): MoneyRow[] {
  return [
    { label: SOLD, amount: figures.revenue },
    { label: COST, amount: figures.cost },
    { label: MARGIN, amount: figures.margin },
  ];
}

function FabricRow({ fabric }: { fabric: FabricMargin }) {
  const profile = useV2Profile();
  const quantity = amountText(fabric.quantity, measureUnit(profile));
  return (
    <li className="flex flex-col gap-2 px-4 py-3">
      <span className="flex flex-col">
        <span className="text-lead text-text">{fabric.fabric}</span>
        <span className="text-body text-text-muted">
          {`${nounCount(fabric.colors, profile.variant)} · ${quantity}`}
        </span>
      </span>
      <FigureTriplet rows={figureRows(fabric.figures)} />
    </li>
  );
}

export interface MarginDetailProps {
  shopId: string;
  query: PeriodQuery;
  nav: DashboardNav;
}

/**
 * Détail de « Marge » (T3) : le total de la période (vendu, coût, marge), puis tissu par
 * tissu — coûts d'arrivage compris, calculés article par article par le serveur.
 */
export function MarginDetail({ shopId, query, nav }: MarginDetailProps) {
  const load = useMargins(shopId, query);
  const title = marginByItem(useV2Profile());
  return (
    <DetailScreen title={title} onBack={nav.close} load={load}>
      {(margins) => (
        <>
          <TotalCard label={MARGIN} rows={figureRows(margins.totals)} />
          {margins.fabrics.length === 0 ? (
            <EmptyState message={NO_MARGIN} />
          ) : (
            <ul
              aria-label={title}
              className="m-0 list-none divide-y divide-border overflow-hidden rounded-lg bg-surface p-0 shadow-card"
            >
              {margins.fabrics.map((fabric) => (
                <FabricRow key={fabric.fabric} fabric={fabric} />
              ))}
            </ul>
          )}
        </>
      )}
    </DetailScreen>
  );
}
