import { TextField } from "../../shared/ui";
import type { LineDraft } from "./draft";

export interface TextileLengthProps {
  line: LineDraft;
  /** Erreur de longueur ou de stock, déjà filtrée par l'écran. */
  error: string | undefined;
  onChange: (line: LineDraft) => void;
}

/**
 * Longueur libre d'une ligne au mètre (design-system § 7.5), au dixième. Posée à côté du prix
 * au mètre (deux colonnes, maquette Figma « 04 Nouvelle vente ») : aide courte, pour tenir
 * dans une demi-largeur à 360 px.
 */
export function TextileLength({ line, error, onChange }: TextileLengthProps) {
  if (line.mode !== "meter") {
    throw new Error(`« ${line.article.name} » : longueur demandée hors vente au mètre`);
  }
  return (
    <TextField
      label="Longueur"
      inputMode="decimal"
      autoComplete="off"
      suffix="m"
      hint="Au dixième, ex. 2,5"
      value={line.length}
      error={error}
      onChange={(event) => {
        onChange({ ...line, length: event.target.value });
      }}
    />
  );
}
