import { TextField } from "../../shared/ui";
import { NOTE_MAX_LENGTH, type V2Line } from "./saleDraft";

export const NOTE_LABEL = "Détail (facultatif)";
export const NOTE_HINT = "Tailles, lot… Sans effet sur le stock.";

/**
 * « Détail » libre de la ligne (Prêt-à-porter, pret-a-porter.md) : « 2 M, 1 L ». Il apparaît
 * sur la ligne repliée, le reçu et le détail de la vente ; il ne touche jamais le stock.
 */
export function LineNote({
  line,
  error,
  onChange,
}: {
  line: V2Line;
  error: string | undefined;
  onChange: (line: V2Line) => void;
}) {
  return (
    <TextField
      label={NOTE_LABEL}
      hint={NOTE_HINT}
      autoComplete="off"
      maxLength={NOTE_MAX_LENGTH}
      value={line.note}
      error={error}
      onChange={(event) => {
        onChange({ ...line, note: event.target.value });
      }}
    />
  );
}
