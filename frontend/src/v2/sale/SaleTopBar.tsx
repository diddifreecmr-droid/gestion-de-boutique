import { ArrowLeft } from "lucide-react";
import { IconButton } from "../../shared/ui";

export const SALE_TITLE = "Nouvelle vente";

/**
 * Barre du haut de la vente (Figma « TopBar ») : ‹ (« Retour ») puis le titre ; la barre du bas
 * de la coquille est cachée pendant la vente. `heading` : le titre est le h1 de la page (faux sur
 * la confirmation, qui a le sien).
 */
export function SaleTopBar({ onBack, heading = true }: { onBack: () => void; heading?: boolean }) {
  const classes = "m-0 min-w-0 flex-1 truncate text-title-sm font-semibold text-text";
  return (
    <header className="-mx-4 -mt-4 flex min-h-(--control-lg) items-center gap-3 border-b border-border bg-surface px-4">
      <IconButton label="Retour" icon={ArrowLeft} onClick={onBack} />
      {heading ? (
        <h1 className={classes}>{SALE_TITLE}</h1>
      ) : (
        <p className={classes}>{SALE_TITLE}</p>
      )}
    </header>
  );
}
