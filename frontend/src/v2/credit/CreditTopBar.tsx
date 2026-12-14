import { ArrowLeft } from "lucide-react";
import { IconButton } from "../../shared/ui";
import { requireText } from "../../shared/ui/controlClasses";

/**
 * Barre du haut d'un sous-écran des Créances du gérant (Figma « TopBar » : fiche client,
 * ajouter une dette, versement) : ‹ « Retour » puis le titre, h1 de la page.
 */
export function CreditTopBar({ title, onBack }: { title: string; onBack: () => void }) {
  requireText("CreditTopBar", "title", title);
  return (
    <header className="-mx-4 -mt-4 flex min-h-(--control-lg) items-center gap-3 border-b border-border bg-surface px-4">
      <IconButton label="Retour" icon={ArrowLeft} onClick={onBack} />
      <h1 className="m-0 min-w-0 flex-1 truncate text-title-sm font-semibold text-text">{title}</h1>
    </header>
  );
}
