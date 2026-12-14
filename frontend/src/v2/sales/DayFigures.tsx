import type { SalePage } from "../../core/gateways/salesContract";
import { Skeleton } from "../../shared/ui";
import { moneyParts } from "../../shared/ui/cardClasses";
import { FIGURES_UNAVAILABLE } from "../home/HeroCard";
import type { Load } from "../home/useHomeLoad";
import { salesCount, soldLabel } from "./salesDay";

export const DEDUCTED = "Annulations déduites";

/** Montant en --text-amount (Figma « Amount », 28 px), « FCFA » plus petit ; `tone` : classe du chiffre. */
function Figure({
  label,
  amount,
  detail,
  tone,
}: {
  label: string;
  amount: number;
  detail: string;
  tone: string;
}) {
  const { figure, unit } = moneyParts(amount);
  return (
    <>
      <span className="text-body">{label}</span>
      <span className={`flex flex-wrap items-baseline gap-1 ${tone}`}>
        <span className="text-amount font-bold tabular-nums">{figure}</span>
        <span className="text-title-sm font-semibold">{unit}</span>
      </span>
      <span className="text-body">{detail}</span>
    </>
  );
}

function Unavailable({ label }: { label: string }) {
  return (
    <>
      <span className="text-body">{label}</span>
      <span className="text-lead font-semibold">{FIGURES_UNAVAILABLE}</span>
    </>
  );
}

/**
 * Les deux chiffres du haut (Figma « Résumé ») : « Vendu » sur fond primary, « Encaissé » sur
 * carte claire, annulations déduites par le serveur. Vendeur : ses ventes ; gérant : la boutique.
 */
export function DayFigures({
  load,
  day,
  today,
}: {
  load: Load<SalePage>;
  day: string;
  today: string;
}) {
  const sold = soldLabel(day, today);
  const ready = load.status === "ready" ? load.value.totals : null;
  return (
    <section aria-label="Chiffres du jour" className="grid grid-cols-2 gap-3">
      <div className="flex min-w-0 flex-col gap-1 rounded-lg bg-primary p-4 text-on-primary">
        {load.status === "loading" ? (
          <Skeleton lines={2} label="Lecture des ventes…" />
        ) : ready === null ? (
          <Unavailable label={sold} />
        ) : (
          <Figure label={sold} amount={ready.total} detail={salesCount(ready.count)} tone="" />
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-1 rounded-lg bg-surface p-4 text-text-muted shadow-card">
        {load.status === "loading" ? (
          <Skeleton lines={2} label="Lecture de l'encaissé…" />
        ) : ready === null ? (
          <Unavailable label="Encaissé" />
        ) : (
          <Figure label="Encaissé" amount={ready.paid} detail={DEDUCTED} tone="text-success-text" />
        )}
      </div>
    </section>
  );
}
