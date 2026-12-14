import { useMemo, useState } from "react";
import { Navigate } from "react-router";
import { useActiveShop } from "../../app/shopContext";
import { useServices } from "../../core/services/servicesContext";
import { businessDate } from "../../features/expenses/businessDay";
import { formatDate, formatMoney } from "../../shared/format";
import type { Notice } from "../ui/NoticeBanner";
import { v2Path } from "../shell/v2Paths";
import { createDashboardDeps, DashboardContext, useDashboardDeps } from "./dashboardDeps";
import { DashboardExpenseForm } from "./DashboardExpenseForm";
import { periodQuery, useDashboardNav } from "./dashboardNav";
import { DashboardScreen } from "./DashboardScreen";
import { FLAGGED_TITLE, recordedDetail, recordedTitle, SOLD_DETAIL_TITLE } from "./dashboardText";
import { DetailScreen } from "./DetailParts";
import { FlaggedSales } from "./FlaggedSales";
import { MarginDetail } from "./MarginDetail";
import { SoldDetail } from "./SoldDetail";
import { useDashboardFigures, usePeriodExpenses } from "./useDashboardLoads";

/** Tableau de bord v2 : réservé au gérant ; tout autre rôle revient à l'accueil v2. */
export function V2DashboardPage() {
  const { role, shopId } = useActiveShop();
  const services = useServices();
  const deps = useMemo(() => createDashboardDeps(services), [services]);
  if (role !== "owner") return <Navigate to={v2Path(shopId)} replace />;
  return (
    <DashboardContext.Provider value={deps}>
      <DashboardViews shopId={shopId} />
    </DashboardContext.Provider>
  );
}

/**
 * Écrans du parcours (T0 à T5 bis) selon l'adresse : le tableau de bord, le détail de
 * « Vendu », de « Marge », les ventes annulées, l'ajout d'une dépense. Les détails attendent
 * la lecture du tableau : ils en prennent la période servie (`first_day`, `last_day`).
 */
function DashboardViews({ shopId }: { shopId: string }) {
  const { now } = useDashboardDeps();
  const today = businessDate(now());
  const nav = useDashboardNav();
  const query = periodQuery(nav.choice, today);
  const figures = useDashboardFigures(shopId, query);
  const dashboard = figures.load.status === "ready" ? figures.load.value : null;
  const expenses = usePeriodExpenses(shopId, dashboard?.period ?? null);
  const [notice, setNotice] = useState<Notice | null>(null);

  if (nav.view === "expense") {
    return (
      <DashboardExpenseForm
        shopId={shopId}
        today={today}
        onBack={nav.close}
        onRecorded={(expense) => {
          setNotice({
            title: recordedTitle(formatMoney(expense.amount)),
            detail: recordedDetail(formatDate(expense.spent_on), expense.description),
          });
          expenses.retry();
          figures.retry();
          nav.close();
        }}
      />
    );
  }
  if (nav.view === "margin") return <MarginDetail shopId={shopId} query={query} nav={nav} />;
  if (nav.view !== null) {
    if (dashboard === null) {
      // Les deux listes ont besoin de la période servie : le tableau se lit d'abord.
      const title = nav.view === "sold" ? SOLD_DETAIL_TITLE : FLAGGED_TITLE;
      return (
        <DetailScreen title={title} onBack={nav.close} load={figures}>
          {() => null}
        </DetailScreen>
      );
    }
    if (nav.view === "sold") {
      return <SoldDetail shopId={shopId} dashboard={dashboard} query={query} nav={nav} />;
    }
    return <FlaggedSales shopId={shopId} dashboard={dashboard} nav={nav} />;
  }
  return (
    <DashboardScreen
      shopId={shopId}
      today={today}
      nav={nav}
      query={query}
      figures={figures}
      expenses={expenses}
      notice={notice}
    />
  );
}
