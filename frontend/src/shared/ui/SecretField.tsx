import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Field } from "./Field";
import {
  FIELD_INPUT,
  FOCUS_OUTLINE,
  PRESS_TRANSITION,
  fieldFrameClasses,
  requireText,
} from "./controlClasses";
import type { TextFieldProps } from "./TextField";

export interface SecretFieldProps extends Omit<TextFieldProps, "type" | "suffix"> {
  /** Ce que le bouton montre ou cache, avec son article : « le code », « le mot de passe ». */
  secretName: string;
}

/**
 * Champ de code ou de mot de passe, masqué par défaut, avec un bouton « Afficher … » /
 * « Masquer … » dans le cadre (vérifier sa saisie avant d'envoyer). Le bouton porte
 * `aria-pressed` et son nom complet ; il ne soumet jamais le formulaire.
 */
export function SecretField({ label, hint, error, id, secretName, ...rest }: SecretFieldProps) {
  requireText("SecretField", "secretName", secretName);
  const [visible, setVisible] = useState(false);
  const toggleLabel = `${visible ? "Masquer" : "Afficher"} ${secretName}`;
  const Icon = visible ? EyeOff : Eye;
  return (
    <Field label={label} hint={hint} error={error} id={id}>
      {(control) => (
        <div className={`${fieldFrameClasses(error !== undefined)} pr-1`}>
          <input
            {...rest}
            {...control}
            type={visible ? "text" : "password"}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className={FIELD_INPUT}
          />
          <button
            type="button"
            aria-label={toggleLabel}
            aria-pressed={visible}
            title={toggleLabel}
            onClick={() => {
              setVisible((current) => !current);
            }}
            className={
              "inline-flex size-11 shrink-0 items-center justify-center rounded-md " +
              `text-text-muted hover:text-primary ${PRESS_TRANSITION} ${FOCUS_OUTLINE}`
            }
          >
            <Icon aria-hidden="true" className="size-6" />
          </button>
        </div>
      )}
    </Field>
  );
}
