import { useId, useRef, type FormEvent, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Button } from "./Button";
import { requireText } from "./controlClasses";
import { useFocusTrap } from "./useFocusTrap";

export interface FormDialogProps {
  /** « Modifier le nom de Issa » */
  title: string;
  /** Champs de la fenêtre et message d'erreur éventuel. */
  children: ReactNode;
  /** Libellé verbe + objet du bouton d'envoi (« Enregistrer le nom »). */
  submitLabel: string;
  submitIcon?: LucideIcon;
  /** Envoi en cours : bouton « Envoi… », appuis ignorés. */
  busy?: boolean;
  /** Libellé du bouton de sortie (« Retour » par défaut). */
  cancelLabel?: string;
  onSubmit: () => void;
  onCancel: () => void;
}

/**
 * Petite fenêtre de saisie (un nom, un rôle) : feuille du bas sur téléphone, centrée dès
 * 600 px, comme ConfirmDialog. Modale ARIA : focus piégé (premier champ d'abord), Échap =
 * Retour, Entrée envoie le formulaire.
 */
export function FormDialog({
  title,
  children,
  submitLabel,
  submitIcon,
  busy = false,
  cancelLabel = "Retour",
  onSubmit,
  onCancel,
}: FormDialogProps) {
  requireText("FormDialog", "title", title);
  requireText("FormDialog", "submitLabel", submitLabel);
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const onKeyDown = useFocusTrap(panelRef, true, onCancel);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!busy) onSubmit();
  };

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-text/50 sm:items-center sm:p-4">
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className="safe-bottom-4 w-full max-w-150 rounded-t-lg bg-surface px-4 pt-4 shadow-sheet sm:rounded-lg"
      >
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
          <h2 id={titleId} className="m-0 text-title-sm font-semibold text-text">
            {title}
          </h2>
          {children}
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" fullWidth onClick={onCancel}>
              {cancelLabel}
            </Button>
            <Button
              type="submit"
              fullWidth
              loading={busy}
              {...(submitIcon === undefined ? {} : { icon: submitIcon })}
            >
              {submitLabel}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
