import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { requireText } from "../../shared/ui/controlClasses";

/** Ton de la tuile : la couleur double le libellé, jamais seule (P7). */
export type StatTone = "success" | "warning" | "danger";

const TONES: Record<StatTone, { soft: string; text: string }> = {
  success: { soft: "bg-success-soft", text: "text-success-text" },
  warning: { soft: "bg-warning-soft", text: "text-warning-text" },
  danger: { soft: "bg-danger-soft", text: "text-danger-text" },
};

export interface StatTileProps {
  icon: LucideIcon;
  tone: StatTone;
  /** « Encaissé », « À recevoir », « Ruptures ». */
  label: string;
  /** Le chiffre, déjà mis en forme (« 98 000 FCFA », « 2 tissus »). */
  value: string;
}

/**
 * « 37 000 FCFA » : l'espace insécable avant l'unité devient une espace simple, pour que
 * « FCFA » passe à la ligne au lieu de déborder d'une tuile étroite (360 px, 3 par ligne).
 */
function wrapUnit(value: string): string {
  return value.replace(/\u00a0FCFA$/, " FCFA");
}

/** Chiffre clé en tuile (Figma « StatTile ») : pictogramme teinté, libellé, valeur. */
export function StatTile({ icon: Icon, tone, label, value }: StatTileProps) {
  requireText("StatTile", "label", label);
  requireText("StatTile", "value", value);
  const { soft, text } = TONES[tone];
  return (
    <p className="m-0 flex min-w-0 flex-col gap-2 rounded-lg bg-surface px-3 py-4 shadow-card">
      <span className={`flex size-10 items-center justify-center rounded-md ${soft}`}>
        <Icon aria-hidden="true" className={`size-6 ${text}`} />
      </span>
      <span className="text-body text-text-muted">{label}</span>
      <span className={`text-title-sm font-semibold tabular-nums ${text}`}>{wrapUnit(value)}</span>
    </p>
  );
}

/** Rangée de tuiles : 3 par ligne sur téléphone (Figma « Chiffres »), région nommée. */
export function StatTileRow({ label, children }: { label: string; children: ReactNode }) {
  requireText("StatTileRow", "label", label);
  return (
    <section aria-label={label} className="grid grid-cols-3 gap-3">
      {children}
    </section>
  );
}
