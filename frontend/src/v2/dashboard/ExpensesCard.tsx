import { useId } from "react";
import { Plus } from "lucide-react";
import type { ExpensePage } from "../../core/gateways/expensesContract";
import { FIGURES_OFFLINE } from "../../features/dashboard/FiguresOffline";
import { formatMoney } from "../../shared/format";
import { Button } from "../../shared/ui";
import { HomePending } from "../home/HomePending";
import type { HomeLoad } from "../home/useHomeLoad";
import { SectionHeader } from "../ui/SectionHeader";
import { ADD_EXPENSE, EXPENSES_FAILED, EXPENSES_LOADING, EXPENSES_TITLE } from "./dashboardText";
import { expenseNotes } from "./dashboardLines";

export interface ExpensesCardProps {
  /** Libellé de la période (« Aujourd'hui », « Du … au … »). */
  periodLabel: string;
  expenses: HomeLoad<ExpensePage | null>;
  onAdd: () => void;
}

/**
 * « Dépenses » (T0, D0) : le total de la période, les notes, puis « Ajouter une dépense »
 * (T5). Aucun calcul de résultat : on note, c'est tout (parcours, principes).
 */
export function ExpensesCard({ periodLabel, expenses, onAdd }: ExpensesCardProps) {
  const id = useId();
  const { load } = expenses;
  const add = (
    <Button variant="secondary" fullWidth icon={Plus} onClick={onAdd}>
      {ADD_EXPENSE}
    </Button>
  );
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <SectionHeader id={id} title={EXPENSES_TITLE} />
      {load.status === "ready" && load.value !== null ? (
        <div className="flex flex-col gap-3 rounded-lg bg-surface p-4 shadow-card">
          <p className="m-0 flex items-baseline justify-between gap-2">
            <span className="text-body text-text-muted">{periodLabel}</span>
            <span className="text-lead font-semibold tabular-nums text-text">
              {formatMoney(load.value.totals.amount)}
            </span>
          </p>
          <p className="m-0 text-body text-text-muted">{expenseNotes(load.value)}</p>
          {add}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <HomePending
            load={load.status === "ready" ? { status: "loading" } : load}
            retry={expenses.retry}
            label={EXPENSES_LOADING}
            offlineMessage={FIGURES_OFFLINE}
            failedMessage={EXPENSES_FAILED}
          />
          {add}
        </div>
      )}
    </section>
  );
}
