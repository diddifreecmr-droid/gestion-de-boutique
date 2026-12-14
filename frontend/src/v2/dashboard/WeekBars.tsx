import { useId, useState } from "react";
import type { Series } from "../../core/gateways/reportingContract";
import { formatMoney } from "../../shared/format";
import { FOCUS_OUTLINE, PRESS_TRANSITION } from "../../shared/ui/controlClasses";
import { barHeight } from "./barScale";
import { barName, shortDay } from "./dashboardLines";
import { WEEK_HINT, WEEK_TITLE, WEEK_UNIT } from "./dashboardText";

export interface WeekBarsProps {
  series: Series;
  /** Jour métier : la barre du jour est mise en avant (couleur primaire, libellé en gras). */
  today: string;
}

/**
 * Ventes des 7 derniers jours (T0, D0) : colonnes fines à bout arrondi, une seule teinte
 * (gris chaud) et le jour mis en avant en primaire. Chaque barre est un bouton : son montant
 * s'affiche au-dessus d'un appui ou au survol, et son nom accessible le dit en entier ; le
 * jour est marqué par défaut (seul libellé direct). Le fuseau n'intervient pas : les jours
 * sont des dates du contrat.
 */
export function WeekBars({ series, today }: WeekBarsProps) {
  const titleId = useId();
  const { points } = series;
  if (points.length < 2) throw new Error(`Série de ${String(points.length)} jour`);
  const max = Math.max(0, ...points.map((point) => point.sales));
  const [shown, setShown] = useState(today);
  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-3 rounded-lg bg-surface p-4 shadow-card"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 id={titleId} className="m-0 text-title-sm font-semibold text-text">
          {WEEK_TITLE}
        </h2>
        <span className="shrink-0 text-body whitespace-nowrap text-text-muted">{WEEK_UNIT}</span>
      </div>
      <ul className="m-0 flex h-50 list-none items-end gap-2 p-0">
        {points.map((point, index) => {
          const isToday = point.day === today;
          const open = point.day === shown;
          const tone = isToday ? "bg-primary" : "bg-border-strong";
          // Le montant peut être plus large que la colonne : collé au bord sur les colonnes du bout.
          const edge = index === 0 ? "self-start" : index === points.length - 1 ? "self-end" : "";
          return (
            <li key={point.day} className="relative flex h-full min-w-0 flex-1 flex-col items-center">
              <button
                type="button"
                aria-label={barName(point)}
                aria-pressed={open}
                onClick={() => {
                  setShown(point.day);
                }}
                className={`group flex h-full w-full flex-col items-center justify-end gap-1 ${FOCUS_OUTLINE}`}
              >
                <span
                  className={`text-label font-semibold whitespace-nowrap tabular-nums text-text ${edge} ${open ? "" : "invisible group-hover:visible"}`}
                >
                  {formatMoney(point.sales).replace(/\s?FCFA$/, "")}
                </span>
                <span className="flex h-36 w-full items-end justify-center">
                  <span
                    aria-hidden="true"
                    className={`block w-7 rounded-t-sm ${tone} ${barHeight(point.sales, max)} ${PRESS_TRANSITION} group-hover:opacity-80`}
                  />
                </span>
                <span
                  className={`text-body ${isToday ? "font-semibold text-primary" : "text-text-muted"}`}
                >
                  {shortDay(point.day)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="m-0 text-body text-text-muted">{WEEK_HINT}</p>
    </section>
  );
}
