import { ChevronLeft } from "lucide-react";
import { Button, IconButton } from "../../shared/ui";

export const SALE_TITLE = "Nouvelle vente";

export interface SaleTopBarProps {
  onBack: () => void;
  /** Le titre est le h1 de la page (faux sur la confirmation, qui a le sien). */
  heading?: boolean;
  /** « Nouvelle vente » par défaut ; l'arrivage (même parcours immersif) donne le sien. */
  title?: string;
  /**
   * Retour en toutes lettres (« Retour à l'accueil », écran Vente enregistrée) : remplace ‹ et
   * le titre ; absent, ‹ seul (« Retour »).
   */
  backLabel?: string;
}

/**
 * Barre du haut d'un parcours immersif (Figma « TopBar ») : ‹ (« Retour ») puis le titre ; la
 * barre du bas de la coquille est cachée pendant ce parcours.
 */
export function SaleTopBar(props: SaleTopBarProps) {
  const { onBack, heading = true, title = SALE_TITLE, backLabel } = props;
  const classes = "m-0 min-w-0 flex-1 truncate text-title-sm font-semibold text-text";
  return (
    <header className="-mx-4 -mt-4 flex min-h-16 items-center gap-3 border-b border-border bg-surface px-4">
      {backLabel === undefined ? (
        <>
          <IconButton label="Retour" icon={ChevronLeft} onClick={onBack} />
          {heading ? <h1 className={classes}>{title}</h1> : <p className={classes}>{title}</p>}
        </>
      ) : (
        <Button variant="ghost" icon={ChevronLeft} onClick={onBack}>
          {backLabel}
        </Button>
      )}
    </header>
  );
}
