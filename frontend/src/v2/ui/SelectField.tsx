import { ChevronDown } from "lucide-react";
import { Field } from "../../shared/ui";
import { FIELD_INPUT, fieldFrameClasses } from "../../shared/ui/controlClasses";

export interface SelectFieldProps {
  label: string;
  hint?: string | undefined;
  error?: string | undefined;
  /** Texte de la première option vide (rien choisi). */
  placeholder: string;
  options: readonly string[];
  /** Valeur choisie ; vide : rien choisi. */
  value: string;
  onChange: (value: string) => void;
}

/**
 * Choix dans une liste (Figma « Couleur », Motos) : `<select>` natif dans le cadre d'un champ
 * (§ 6.2), libellé au-dessus, aide et erreur reliées. Une valeur hors de la liste est une
 * erreur de câblage (fail-fast), jamais une option inventée.
 */
export function SelectField(props: SelectFieldProps) {
  const { label, hint, error, placeholder, options, value, onChange } = props;
  if (value !== "" && !options.includes(value)) {
    throw new Error(`SelectField « ${label} » : valeur « ${value} » hors de la liste`);
  }
  return (
    <Field label={label} hint={hint} error={error}>
      {(control) => (
        <div className={`${fieldFrameClasses(error !== undefined)} relative`}>
          <select
            {...control}
            value={value}
            onChange={(event) => {
              onChange(event.target.value);
            }}
            className={`${FIELD_INPUT} appearance-none pr-6 font-semibold`}
          >
            <option value="">{placeholder}</option>
            {options.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden="true"
            className="pointer-events-none absolute right-4 size-4 text-text-muted"
          />
        </div>
      )}
    </Field>
  );
}
