import { ArrowLeft } from "lucide-react";
import { IconButton } from "../../shared/ui";

export const SALE_TITLE = "Nouvelle vente";

export interface SaleTopBarProps {
  onBack: () => void;
  /** Le titre est le h1 de la page (faux sur la confirmation, qui a le sien). */
  heading?: boolean;
  /** « Nouvelle vente » par défaut ; l'arrivage (même parcours immersif) donne le sien. */
  title?: string;
}

/**
 * Barre du haut d'un parcours immersif (Figma « TopBar ») : ‹ (« Retour ») puis le titre ; la
 * barre du bas de la coquille est cachée pendant ce parcours.
 */
export function SaleTopBar({ onBack, heading = true, title = SALE_TITLE }: SaleTopBarProps) {
  const classes = "m-0 min-w-0 flex-1 truncate text-title-sm font-semibold text-text";
  return (
    <header className="-mx-4 -mt-4 flex min-h-(--control-lg) items-center gap-3 border-b border-border bg-surface px-4">
      <IconButton label="Retour" icon={ArrowLeft} onClick={onBack} />
      {heading ? <h1 className={classes}>{title}</h1> : <p className={classes}>{title}</p>}
    </header>
  );
}
