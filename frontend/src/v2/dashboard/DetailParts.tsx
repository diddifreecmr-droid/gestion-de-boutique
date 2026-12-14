import type { ReactNode } from "react";
import { formatMoney } from "../../shared/format";
import { requireText } from "../../shared/ui/controlClasses";
import { HomePending } from "../home/HomePending";
import type { HomeLoad } from "../home/useHomeLoad";
import { V2TopBar } from "../ui/V2TopBar";
import { DETAIL_FAILED, DETAIL_LOADING } from "./dashboardText";
import { FIGURES_OFFLINE } from "../../features/dashboard/FiguresOffline";

export interface MoneyRow {
  label: string;
  amount: number;
}

/** Carte « Total » (T2, T3, T4) : une ou plusieurs lignes libellé → montant. */
export function TotalCard({ label, rows }: { label: string; rows: readonly MoneyRow[] }) {
  requireText("TotalCard", "label", label);
  if (rows.length === 0) throw new Error("TotalCard : aucune ligne");
  return (
    <dl
      aria-label={label}
      className="m-0 flex flex-col gap-2 rounded-lg bg-surface p-4 shadow-card"
    >
      {rows.map((row) => (
        <div key={row.label} className="flex items-baseline justify-between gap-2">
          <dt className="text-body text-text-muted">{row.label}</dt>
          <dd
            className={`m-0 text-lead font-semibold tabular-nums ${row.amount < 0 ? "text-danger-text" : "text-text"}`}
          >
            {formatMoney(row.amount)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Trois montants d'une ligne (vendu, coût, marge), lisibles sans le tableau. */
export function FigureTriplet({ rows }: { rows: readonly MoneyRow[] }) {
  return (
    <dl className="m-0 grid grid-cols-3 gap-2">
      {rows.map((row) => (
        <div key={row.label} className="flex flex-col">
          <dt className="text-body text-text-muted">{row.label}</dt>
          <dd
            className={`m-0 text-label font-semibold tabular-nums ${row.amount < 0 ? "text-danger-text" : "text-text"}`}
          >
            {formatMoney(row.amount)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export interface DetailScreenProps<T> {
  title: string;
  onBack: () => void;
  load: HomeLoad<T>;
  /** Contenu quand la lecture est prête. */
  children: (value: T) => ReactNode;
  /** Au-dessus du contenu, toujours affiché (bascule « Par vente | Par vendeur »). */
  header?: ReactNode;
}

/**
 * Sous-écran du tableau de bord (T2 à T4) : barre du haut avec ‹, puis le contenu, ou l'état
 * d'attente (squelette, hors connexion, refus avec « Réessayer » dans un `role="alert"`).
 */
export function DetailScreen<T>({ title, onBack, load, children, header }: DetailScreenProps<T>) {
  return (
    <>
      <V2TopBar title={title} onBack={onBack} />
      {header}
      {load.load.status === "ready" ? (
        children(load.load.value)
      ) : (
        <HomePending
          load={load.load}
          retry={load.retry}
          label={DETAIL_LOADING}
          offlineMessage={FIGURES_OFFLINE}
          failedMessage={DETAIL_FAILED}
        />
      )}
    </>
  );
}
