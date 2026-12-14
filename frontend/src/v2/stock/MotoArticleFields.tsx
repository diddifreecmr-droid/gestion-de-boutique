import { AmountField, TextField } from "../../shared/ui";
import type { ArticleFieldsProps } from "./ArticleFields";

/** Motos (motos.md « Ajouter un article ») : marque, modèle, cylindrée facultative, prix. */
export function MotoArticleFields({ draft, errors, set }: ArticleFieldsProps) {
  return (
    <>
      <TextField
        label="Marque"
        autoComplete="off"
        value={draft.fabric}
        error={errors.fabric}
        onChange={(event) => {
          set({ fabric: event.target.value });
        }}
      />
      <TextField
        label="Modèle"
        autoComplete="off"
        value={draft.color}
        error={errors.color}
        onChange={(event) => {
          set({ color: event.target.value });
        }}
      />
      <TextField
        label="Cylindrée (facultatif)"
        inputMode="numeric"
        autoComplete="off"
        suffix="cm³"
        value={draft.rollLength}
        error={errors.rollLength}
        onChange={(event) => {
          set({ rollLength: event.target.value });
        }}
      />
      <AmountField
        label="Prix de vente"
        value={draft.price}
        error={errors.price}
        onChange={(price) => {
          set({ price });
        }}
      />
    </>
  );
}
