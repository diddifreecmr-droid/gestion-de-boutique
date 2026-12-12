import { ArrowLeft } from "lucide-react";
import { IconButton } from "../../shared/ui";
import { requireText } from "../../shared/ui/controlClasses";

export interface V2TopBarProps {
  /** Titre de l'écran, h1 de la page. */
  title: string;
  /** « Retour » (‹) : l'écran parent. */
  onBack: () => void;
}

/**
 * Barre du haut d'un sous-écran v2 (Figma « TopBar », parcours Plus, Créances…) : ‹ « Retour »
 * puis le titre. Collée sous l'en-tête de la coquille (marges négatives du `main`).
 */
export function V2TopBar({ title, onBack }: V2TopBarProps) {
  requireText("V2TopBar", "title", title);
  return (
    <header className="-mx-4 -mt-4 flex min-h-(--control-lg) items-center gap-3 border-b border-border bg-surface px-4">
      <IconButton label="Retour" icon={ArrowLeft} onClick={onBack} />
      <h1 className="m-0 min-w-0 flex-1 truncate text-title-sm font-semibold text-text">{title}</h1>
    </header>
  );
}
