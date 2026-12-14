import { useState } from "react";
import { useNavigate } from "react-router";
import type { ExpensePage } from "../../core/gateways/expensesContract";
import { FIGURES_OFFLINE } from "../../features/dashboard/FiguresOffline";
import type { Dashboard, PeriodQuery } from "../../core/gateways/reportingContract";
import { useWideScreen } from "../../features/dashboard/margins/useWideScreen";
import { HomePending } from "../home/HomePending";
import type { HomeLoad } from "../home/useHomeLoad";
import { v2Path } from "../shell/v2Paths";
import { NoticeBanner, type Notice } from "../ui/NoticeBanner";
import { V2TopBar } from "../ui/V2TopBar";
import { DashboardKpis } from "./DashboardKpis";
import { choiceLabel, type DashboardNav } from "./dashboardNav";
import {
  DASHBOARD_TITLE,
  FIGURES_FAILED,
  FIGURES_LOADING,
  WEEK_FAILED,
  WEEK_LOADING,
} from "./dashboardText";
import { SellersBlock, TopFabricsBlock } from "./DesktopBlocks";
import { ExpensesCard } from "./ExpensesCard";
import { PeriodButton, PeriodSheet } from "./PeriodSheet";
import { useStockCounts, useSupplierDue, useWeekSeries } from "./useDashboardLoads";
import { WatchList } from "./WatchList";
import { WeekBars } from "./WeekBars";

export interface DashboardScreenProps {
  shopId: string;
  today: string;
  nav: DashboardNav;
  query: PeriodQuery;
  figures: HomeLoad<Dashboard>;
  expenses: HomeLoad<ExpensePage | null>;
  /** Message après une dépense enregistrée (T5 bis). */
  notice: Notice | null;
}

/**
 * Tableau de bord (T0 téléphone, D0 ordinateur) : période, Vendu / Encaissé / Marge, ventes
 * des 7 derniers jours, « À regarder », dépenses. Sur ordinateur (≥ 1024 px, un seul arbre de
 * composants) : comparaison sous chaque chiffre, ventes par vendeur et tissus les plus vendus.
 * Chaque bloc se lit à part : un bloc en panne n'efface pas les autres.
 */
export function DashboardScreen(props: DashboardScreenProps) {
  const { shopId, today, nav, query, figures, expenses, notice } = props;
  const navigate = useNavigate();
  const wide = useWideScreen();
  const [sheetOpen, setSheetOpen] = useState(false);
  const week = useWeekSeries(shopId, today);
  const stock = useStockCounts(shopId);
  const suppliers = useSupplierDue(shopId);

  const kpis =
    figures.load.status === "ready" ? (
      <DashboardKpis
        dashboard={figures.load.value}
        onOpenSold={() => {
          nav.open("sold");
        }}
        onOpenMargin={() => {
          nav.open("margin");
        }}
      />
    ) : (
      <HomePending
        load={figures.load}
        retry={figures.retry}
        label={FIGURES_LOADING}
        offlineMessage={FIGURES_OFFLINE}
        failedMessage={FIGURES_FAILED}
      />
    );
  const bars =
    week.load.status === "ready" ? (
      <WeekBars series={week.load.value} today={today} />
    ) : (
      <HomePending
        load={week.load}
        retry={week.retry}
        label={WEEK_LOADING}
        offlineMessage={FIGURES_OFFLINE}
        failedMessage={WEEK_FAILED}
      />
    );
  const watch =
    figures.load.status === "ready" ? (
      <WatchList
        shopId={shopId}
        dashboard={figures.load.value}
        stock={stock.load}
        suppliers={suppliers.load}
        onOpenFlagged={() => {
          nav.open("flagged");
        }}
      />
    ) : null;
  const spend = (
    <ExpensesCard
      periodLabel={choiceLabel(nav.choice)}
      expenses={expenses}
      onAdd={() => {
        nav.open("expense");
      }}
    />
  );

  return (
    <>
      <V2TopBar title={DASHBOARD_TITLE} onBack={() => void navigate(v2Path(shopId))} />
      {notice !== null && <NoticeBanner notice={notice} />}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-end">
        <PeriodButton
          choice={nav.choice}
          onOpen={() => {
            setSheetOpen(true);
          }}
        />
      </div>
      {kpis}
      {wide ? (
        <>
          <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
            {bars}
            <div className="flex flex-col gap-4">
              <SellersBlock shopId={shopId} query={query} />
              <TopFabricsBlock shopId={shopId} query={query} />
            </div>
          </div>
          <div className="grid gap-4 lg:grid-cols-2 lg:items-start">
            {watch}
            {spend}
          </div>
        </>
      ) : (
        <>
          {bars}
          {watch}
          {spend}
        </>
      )}
      {sheetOpen && (
        <PeriodSheet
          choice={nav.choice}
          today={today}
          onChoose={(choice) => {
            nav.choose(choice);
            setSheetOpen(false);
          }}
          onClose={() => {
            setSheetOpen(false);
          }}
        />
      )}
    </>
  );
}
