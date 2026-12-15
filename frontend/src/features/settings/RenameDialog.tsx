import { useState } from "react";
import { Check } from "lucide-react";
import { FormDialog, TextField } from "../../shared/ui";
import { FormMessage } from "../expenses/FormMessage";
import { useAction } from "../shopSettings/useAction";

/** Bornes du serveur pour un nom de personne ou de boutique (1 à 120 caractères). */
export const NAME_MAX = 120;
export const NAME_EMPTY = "Le nom est vide";

export interface RenameDialogProps {
  /** « Modifier le nom de Issa », « Modifier mon nom »… */
  title: string;
  /** Libellé du champ (« Nom », « Nom de la boutique »). */
  label: string;
  submitLabel: string;
  initial: string;
  /** Envoi du nouveau nom ; un refus de l'API ou une coupure s'affiche dans la fenêtre. */
  save: (name: string) => Promise<void>;
  onDone: (name: string) => void;
  onCancel: () => void;
}

/**
 * Fenêtre « Modifier le nom » (personne ou boutique) : champ prérempli, vérifié avant l'envoi
 * (vide refusé, espaces autour retirés) ; un nom inchangé ferme la fenêtre sans rien envoyer.
 */
export function RenameDialog({
  title,
  label,
  submitLabel,
  initial,
  save,
  onDone,
  onCancel,
}: RenameDialogProps) {
  const [name, setName] = useState(initial);
  const [error, setError] = useState<string | undefined>(undefined);
  const action = useAction();
  const submit = () => {
    const wanted = name.trim();
    if (wanted === "") {
      setError(NAME_EMPTY);
      return;
    }
    if (wanted === initial) {
      onCancel();
      return;
    }
    void action
      .run("rename", () => save(wanted))
      .then((done) => {
        if (done) onDone(wanted);
      });
  };
  return (
    <FormDialog
      title={title}
      submitLabel={submitLabel}
      submitIcon={Check}
      busy={action.busy !== null}
      onSubmit={submit}
      onCancel={onCancel}
    >
      <TextField
        label={label}
        value={name}
        maxLength={NAME_MAX}
        autoComplete="off"
        error={error}
        onChange={(event) => {
          setName(event.target.value);
          setError(undefined);
        }}
      />
      {action.message !== null && <FormMessage text={action.message} />}
    </FormDialog>
  );
}
