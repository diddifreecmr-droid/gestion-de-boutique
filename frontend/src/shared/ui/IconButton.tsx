import type { LucideIcon } from "lucide-react";
import { FOCUS_OUTLINE, PRESS_TRANSITION, requireText } from "./controlClasses";

export interface IconButtonProps {
  /** Nom lu par les lecteurs d'écran et affiché en info-bulle : l'action et son objet. */
  label: string;
  icon: LucideIcon;
  onClick: () => void;
}

/**
 * Bouton icône seule (design-system § 6.1, exception à P5 réservée aux gestes universels :
 * fermer, retirer ✕). Cible 48 px, fond `primary-soft`, icône `primary` ; le nom complet est
 * toujours porté (`aria-label` + `title`), jamais une icône muette.
 */
export function IconButton({ label, icon: Icon, onClick }: IconButtonProps) {
  requireText("IconButton", "label", label);
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={
        "inline-flex size-(--control-md) shrink-0 items-center justify-center rounded-md " +
        `bg-primary-soft text-primary ${PRESS_TRANSITION} ${FOCUS_OUTLINE}`
      }
    >
      <Icon aria-hidden="true" className="size-6" />
    </button>
  );
}
