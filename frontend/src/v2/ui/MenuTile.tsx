import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { FOCUS_OUTLINE, PRESS_TRANSITION, requireText } from "../../shared/ui/controlClasses";

export interface MenuTileProps {
  icon: LucideIcon;
  /** Mot sous l'icône (P5 : une icône a toujours un mot). */
  label: string;
  onClick: () => void;
}

/**
 * Tuile de l'écran Plus (Figma « MenuTile », écran 08 Plus) : pictogramme sur carré
 * `primary-soft` (48 px), libellé en gras dessous, aligné à gauche ; 120 px de haut au moins.
 */
export function MenuTile({ icon: Icon, label, onClick }: MenuTileProps) {
  requireText("MenuTile", "label", label);
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        "flex min-h-30 w-full flex-col items-start gap-3 rounded-lg bg-surface " +
        "p-4 text-left text-lead font-bold text-text shadow-card hover:bg-primary-soft " +
        `active:bg-primary-soft ${PRESS_TRANSITION} ${FOCUS_OUTLINE}`
      }
    >
      <span className="flex size-12 items-center justify-center rounded-md bg-primary-soft">
        <Icon aria-hidden="true" className="size-6 text-primary" />
      </span>
      <span>{label}</span>
    </button>
  );
}

/** Grille des tuiles : 2 par ligne, région nommée. */
export function MenuTileGrid({ label, children }: { label: string; children: ReactNode }) {
  requireText("MenuTileGrid", "label", label);
  return (
    <nav aria-label={label} className="grid grid-cols-2 gap-4">
      {children}
    </nav>
  );
}
