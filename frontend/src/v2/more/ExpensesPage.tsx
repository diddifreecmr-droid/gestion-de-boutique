import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useNavigate } from "react-router";
import { useActiveShop } from "../../app/shopContext";
import type { ExpensePage } from "../../core/gateways/expensesContract";
import { businessDate } from "../../features/expenses/businessDay";
import { formatDate, formatMoney } from "../../shared/format";
import { Button, EmptyState, IconButton, ListCard, ListCardRow } from "../../shared/ui";
import { HomePending } from "../home/HomePending";
import { useHomeLoad } from "../home/useHomeLoad";
import { V2_SEGMENTS, v2Path } from "../shell/v2Paths";
import { NoticeBanner, type Notice } from "../ui/NoticeBanner";
import { V2TopBar } from "../ui/V2TopBar";
import { ExpenseForm } from "./ExpenseForm";
import {
  monthBounds,
  monthLabel,
  monthName,
  monthOf,
  sameMonth,
  shiftMonth,
  type Month,
} from "./expensePeriod";
import {
  ADD_EXPENSE,
  EXPENSES_LABEL,
  EXPENSES_TITLE,
  expensesText,
  LIST_FAILED,
  LIST_OFFLINE,
  NEXT_MONTH,
  NEXT_MONTH_BLOCKED,
  NO_EXPENSE,
  NO_NOTE,
  PERIOD_LABEL,
  PREVIOUS_MONTH,
  recordedDetail,
  recordedTitle,
} from "./expenseText";
import { useMoreDeps } from "./moreDeps";

type View = { kind: "list" } | { kind: "add" };

/**
 * Dépenses (P5, gérant) : la période (« Ce mois » par défaut, mois par mois), le total, « Ajouter
 * une dépense » (montant, date, notes) et la liste par date. Une dépense enregistrée ramène à
 * la liste avec un message et relit la période.
 */
export function ExpensesPage() {
  const { shopId } = useActiveShop();
  const navigate = useNavigate();
  const { expenses, now } = useMoreDeps();
  const today = businessDate(now());
  const current = monthOf(today);
  const [month, setMonth] = useState<Month>(current);
  const [view, setView] = useState<View>({ kind: "list" });
  const [notice, setNotice] = useState<Notice | null>(null);
  const bounds = monthBounds(month);
  const page = useHomeLoad(`v2-expenses:${shopId}:${bounds.from}`, () =>
    expenses.list(shopId, bounds),
  );
  const toList = () => {
    setView({ kind: "list" });
    page.retry();
  };

  if (view.kind === "add") {
    return (
      <ExpenseForm
        shopId={shopId}
        today={today}
        onBack={toList}
        onRecorded={(expense) => {
          setNotice({
            title: recordedTitle(formatMoney(expense.amount)),
            detail: recordedDetail(formatDate(expense.spent_on), expense.description),
          });
          setMonth(monthOf(expense.spent_on));
          toList();
        }}
      />
    );
  }
  return (
    <>
      <V2TopBar
        title={EXPENSES_TITLE}
        onBack={() => void navigate(v2Path(shopId, V2_SEGMENTS.more))}
      />
      {notice !== null && <NoticeBanner notice={notice} />}
      <div className="flex items-center gap-2" role="group" aria-label={PERIOD_LABEL}>
        <IconButton
          label={PREVIOUS_MONTH}
          icon={ChevronLeft}
          onClick={() => {
            setNotice(null);
            setMonth(shiftMonth(month, -1));
          }}
        />
        <p className="m-0 min-w-0 flex-1 text-center text-lead font-semibold text-text">
          {monthLabel(month, current)}
        </p>
        <Button
          variant="secondary"
          icon={ChevronRight}
          aria-label={NEXT_MONTH}
          {...(sameMonth(month, current) ? { disabledReason: NEXT_MONTH_BLOCKED } : {})}
          onClick={() => {
            setNotice(null);
            setMonth(shiftMonth(month, 1));
          }}
        >
          <span className="sr-only">{NEXT_MONTH}</span>
        </Button>
      </div>
      <Button
        variant="secondary"
        fullWidth
        icon={Plus}
        onClick={() => {
          setNotice(null);
          setView({ kind: "add" });
        }}
      >
        {ADD_EXPENSE}
      </Button>
      {page.load.status !== "ready" ? (
        <HomePending
          load={page.load}
          retry={page.retry}
          label="Lecture des dépenses…"
          offlineMessage={LIST_OFFLINE}
          failedMessage={LIST_FAILED}
        />
      ) : (
        <Ready page={page.load.value} month={month} />
      )}
    </>
  );
}

function Ready({ page, month }: { page: ExpensePage; month: Month }) {
  const valid = page.items.filter((expense) => expense.status === "valid");
  return (
    <>
      <p className="m-0 flex items-baseline justify-between gap-4 rounded-lg bg-surface p-4 shadow-card">
        <span className="text-body text-text-muted">
          {`${monthName(month)} · ${expensesText(valid.length)}`}
        </span>
        <strong className="text-lead font-bold tabular-nums text-text">
          {formatMoney(page.totals.amount)}
        </strong>
      </p>
      {page.items.length === 0 ? (
        <EmptyState message={NO_EXPENSE} />
      ) : (
        <ListCard label={EXPENSES_LABEL}>
          {page.items.map((expense) => (
            <ListCardRow
              key={expense.id}
              title={`${formatDate(expense.spent_on)} · ${expense.description ?? NO_NOTE}`}
              amount={expense.amount}
              cancelled={expense.status !== "valid"}
            />
          ))}
        </ListCard>
      )}
    </>
  );
}
