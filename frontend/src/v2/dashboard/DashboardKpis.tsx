import { Banknote, ReceiptText, TrendingUp, type LucideIcon } from "lucide-react";
import type { Compared, Dashboard } from "../../core/gateways/reportingContract";
import { comparison } from "../../features/dashboard/homeText";
import { useWideScreen } from "../../features/dashboard/margins/useWideScreen";
import { formatMoney } from "../../shared/format";
import { FOCUS_OUTLINE, PRESS_TRANSITION, requireText } from "../../shared/ui/controlClasses";
import { changeChip, COLLECTED, FIGURES_LABEL, MARGIN, SOLD } from "./dashboardText";

interface Tint {
  soft: string;
  text: string;
}
/** Teintes des trois chiffres (Figma 07) : Vendu en primaire, Encaissé en vert, Marge en violet. */
const PRIMARY: Tint = { soft: "bg-primary-soft", text: "text-text" };
const SUCCESS: Tint = { soft: "bg-success-soft", text: "text-success-text" };
const CREDIT: Tint = { soft: "bg-credit-soft", text: "text-credit-text" };

export interface KpiTileProps {
  icon: LucideIcon;
  tint: Tint;
  label: string;
  value: Compared;
  /** Comparaison avec la période précédente (ordinateur seulement, D0). */
  compare: { period: Dashboard["period"] } | null;
  onOpen?: () => void;
}

/**
 * Chiffre clé du tableau de bord (Figma « Vendu », « Encaissé », « Marge ») : pictogramme
 * teinté, libellé, montant ; sur ordinateur, la puce « + 12 % par rapport à hier ». Vendu et
 * Marge s'ouvrent d'un appui (T2, T3).
 */
export function KpiTile({ icon: Icon, tint, label, value, compare, onOpen }: KpiTileProps) {
  requireText("KpiTile", "label", label);
  const negative = value.value < 0;
  const chip = compare === null ? null : comparison(value, compare.period);
  const content = (
    <>
      <span className={`flex size-12 shrink-0 items-center justify-center rounded-md ${tint.soft}`}>
        <Icon aria-hidden="true" className={`size-6 ${tint.text}`} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-body text-text-muted">{label}</span>
        <span
          className={`text-amount font-bold tabular-nums ${negative ? "text-danger-text" : tint.text}`}
        >
          {formatMoney(value.value)}
        </span>
        {chip !== null && (
          <span className="self-start rounded-sm bg-bg px-2 py-1 text-body text-text-muted">
            {"change" in chip ? changeChip(chip.change, chip.reference) : chip.note}
          </span>
        )}
      </span>
    </>
  );
  const frame = "flex w-full items-center gap-3 rounded-lg bg-surface p-4 text-left shadow-card";
  if (onOpen === undefined) return <p className={`m-0 ${frame}`}>{content}</p>;
  return (
    <button
      type="button"
      onClick={onOpen}
      className={`${frame} hover:bg-primary-soft ${PRESS_TRANSITION} ${FOCUS_OUTLINE}`}
    >
      {content}
    </button>
  );
}

export interface DashboardKpisProps {
  dashboard: Dashboard;
  onOpenSold: () => void;
  onOpenMargin: () => void;
}

/**
 * Vendu, Encaissé, Marge (T0) : empilés sur téléphone, en rangée sur ordinateur (D0) où la
 * comparaison avec la période précédente s'ajoute sous chaque chiffre. Pas de « résultat ».
 */
export function DashboardKpis({ dashboard, onOpenSold, onOpenMargin }: DashboardKpisProps) {
  const wide = useWideScreen();
  const compare = wide ? { period: dashboard.period } : null;
  const { summary } = dashboard;
  return (
    <section aria-label={FIGURES_LABEL} className="grid gap-3 lg:grid-cols-3 lg:gap-4">
      <KpiTile
        icon={ReceiptText}
        tint={PRIMARY}
        label={SOLD}
        value={summary.sales}
        compare={compare}
        onOpen={onOpenSold}
      />
      <KpiTile
        icon={Banknote}
        tint={SUCCESS}
        label={COLLECTED}
        value={summary.collected}
        compare={compare}
      />
      <KpiTile
        icon={TrendingUp}
        tint={CREDIT}
        label={MARGIN}
        value={summary.margin}
        compare={compare}
        onOpen={onOpenMargin}
      />
    </section>
  );
}
