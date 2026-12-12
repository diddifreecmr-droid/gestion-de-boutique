import { FOCUS_OUTLINE, PRESS_TRANSITION, requireText } from "../../shared/ui/controlClasses";

export interface SectionHeaderProps {
  /** Titre de la section (« Mes dernières ventes »). */
  title: string;
  /** Id du titre, pour relier la section (`aria-labelledby`). */
  id?: string;
  /** Lien d'action à droite (« Tout voir ») ; absent : titre seul. */
  action?: { label: string; onClick: () => void };
}

/**
 * En-tête de section v2 (Figma « SectionHeader », écran 02 Accueil) : titre à gauche, action
 * en mot à droite, 48 px de haut. L'action est un vrai bouton (cible ≥ 48 px).
 */
export function SectionHeader({ title, id, action }: SectionHeaderProps) {
  requireText("SectionHeader", "title", title);
  if (action !== undefined) requireText("SectionHeader", "action.label", action.label);
  return (
    <div className="flex min-h-12 items-center gap-2">
      <h2 id={id} className="m-0 min-w-0 flex-1 text-title-sm font-semibold text-text">
        {title}
      </h2>
      {action !== undefined && (
        <button
          type="button"
          onClick={action.onClick}
          className={
            "min-h-(--control-md) shrink-0 rounded-md px-2 text-label font-semibold " +
            `text-primary hover:bg-primary-soft ${PRESS_TRANSITION} ${FOCUS_OUTLINE}`
          }
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
