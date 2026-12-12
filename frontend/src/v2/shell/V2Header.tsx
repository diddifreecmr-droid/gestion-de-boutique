import { CircleUser } from "lucide-react";
import { ShopLogo } from "../../shared/ui";
import { FOCUS_OUTLINE, PRESS_TRANSITION } from "../../shared/ui/controlClasses";

export interface V2HeaderProps {
  shopName: string;
  /** Logo envoyé par le gérant ; `null` : initiales sur fond primary. */
  logoSrc: string | null;
  onAccountClick: () => void;
}

/**
 * En-tête v2 (Figma « AppHeader », écran 02 Accueil) : logo ou initiales, nom de la boutique,
 * « Compte » à droite. **Aucune cloche** : les notifications sont retirées (parcours Accueil).
 */
export function V2Header({ shopName, logoSrc, onAccountClick }: V2HeaderProps) {
  return (
    <header className="flex min-h-(--control-lg) items-center gap-3 border-b border-border bg-surface px-4">
      <ShopLogo name={shopName} src={logoSrc} />
      <p className="m-0 min-w-0 flex-1 truncate text-title-sm font-semibold text-text">
        {shopName}
      </p>
      <button
        type="button"
        aria-label="Mon compte"
        onClick={onAccountClick}
        className={
          "inline-flex min-h-(--control-md) shrink-0 items-center gap-1 rounded-md px-2 " +
          "text-label font-semibold whitespace-nowrap text-primary hover:bg-primary-soft " +
          `${PRESS_TRANSITION} ${FOCUS_OUTLINE}`
        }
      >
        <CircleUser aria-hidden="true" className="size-6 shrink-0" />
        <span>Compte</span>
      </button>
    </header>
  );
}
