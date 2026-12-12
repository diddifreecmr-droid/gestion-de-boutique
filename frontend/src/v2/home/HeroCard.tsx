import type { ReactNode } from "react";
import { CirclePlus } from "lucide-react";
import { Button, Skeleton } from "../../shared/ui";
import { moneyParts } from "../../shared/ui/cardClasses";
import type { HomeSales } from "./homeSales";
import { greetingDate, salesDetail } from "./homeText";
import type { Load } from "./useHomeLoad";

/** Chiffres indisponibles dans la carte ; la section des ventes dit pourquoi, avec « Réessayer ». */
export const FIGURES_UNAVAILABLE = "Chiffres indisponibles";

/** Montant du jour en --text-kpi, « FCFA » plus petit, nombre de ventes dessous. */
function HeroFigure({ label, amount, detail }: { label: string; amount: number; detail: string }) {
  const { figure, unit } = moneyParts(amount);
  return (
    <p className="m-0 flex flex-col">
      <span className="text-body">{label}</span>
      <span className="flex flex-wrap items-baseline gap-1">
        <span className="text-kpi font-bold tabular-nums">{figure}</span>
        <span className="text-title-sm font-semibold">{unit}</span>
      </span>
      <span className="text-body">{detail}</span>
    </p>
  );
}

/** Le chiffre du jour selon l'état de la lecture ; `wholeShop` : « · toute la boutique ». */
export function HeroFigures({
  load,
  label,
  wholeShop,
}: {
  load: Load<HomeSales>;
  label: string;
  wholeShop: boolean;
}) {
  if (load.status === "ready") {
    const { total, count } = load.value;
    return <HeroFigure label={label} amount={total} detail={salesDetail(count, wholeShop)} />;
  }
  if (load.status === "loading") return <Skeleton lines={2} label="Lecture des ventes du jour…" />;
  return (
    <p className="m-0 flex flex-col">
      <span className="text-body">{label}</span>
      <span className="text-lead font-semibold">{FIGURES_UNAVAILABLE}</span>
    </p>
  );
}

/**
 * Carte du haut (Figma « Ventes du jour », A0 / A1) : « Bonjour », la date du jour, le chiffre
 * (`children`) et le gros bouton « Nouvelle vente », sur fond primary.
 */
export function HeroCard({
  now,
  children,
  onNewSale,
}: {
  now: Date;
  children: ReactNode;
  onNewSale: () => void;
}) {
  return (
    <section
      aria-label="Ma journée"
      className="flex flex-col gap-3 rounded-lg bg-primary p-5 text-on-primary"
    >
      <p className="m-0 flex flex-col">
        <span className="text-title font-bold">Bonjour</span>
        <span className="text-body">{greetingDate(now)}</span>
      </p>
      {children}
      <Button variant="secondary" size="lg" fullWidth icon={CirclePlus} onClick={onNewSale}>
        Nouvelle vente
      </Button>
    </section>
  );
}
