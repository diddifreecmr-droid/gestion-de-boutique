import { useActivePieceWords } from "../../core/profile/activeProfile";
import { AmountField, TextField } from "../../shared/ui";
import type { ArticleDraft, DraftErrors } from "./newArticleDraft";

export const FABRIC_HINT = "Un tissu existant ou un nouveau nom";
export const ITEM_HINT = "Un article existant ou un nouveau nom";
export const THRESHOLD_HINT = "Pastille « Stock bas » sous cette quantité";

export interface ArticleFieldsProps {
  draft: ArticleDraft;
  errors: DraftErrors;
  set: (patch: Partial<ArticleDraft>) => void;
}

/** Alerte stock bas (facultatif), dans l'unité comptée (« m », « pièces »). */
function ThresholdField({ draft, errors, set, suffix }: ArticleFieldsProps & { suffix: string }) {
  return (
    <TextField
      label="Alerte stock bas (facultatif)"
      hint={THRESHOLD_HINT}
      inputMode="decimal"
      autoComplete="off"
      suffix={suffix}
      value={draft.threshold}
      error={errors.threshold}
      onChange={(event) => {
        set({ threshold: event.target.value });
      }}
    />
  );
}

/** Textile (Figma S6) : tissu, couleur, longueur d'un rouleau, prix au mètre, alerte. */
export function TextileFields(props: ArticleFieldsProps) {
  const { draft, errors, set } = props;
  const words = useActivePieceWords();
  return (
    <>
      <TextField
        label="Tissu"
        hint={FABRIC_HINT}
        autoComplete="off"
        value={draft.fabric}
        error={errors.fabric}
        onChange={(event) => {
          set({ fabric: event.target.value });
        }}
      />
      <TextField
        label="Couleur"
        autoComplete="off"
        value={draft.color}
        error={errors.color}
        onChange={(event) => {
          set({ color: event.target.value });
        }}
      />
      <TextField
        label={`Longueur ${words.of} (facultatif)`}
        hint={`Pour compter le stock en ${words.many} ; vide : tissu vendu au mètre seulement`}
        inputMode="decimal"
        autoComplete="off"
        suffix="m"
        value={draft.rollLength}
        error={errors.rollLength}
        onChange={(event) => {
          set({ rollLength: event.target.value });
        }}
      />
      <AmountField
        label="Prix de vente au mètre"
        value={draft.price}
        error={errors.price}
        onChange={(price) => {
          set({ price });
        }}
      />
      <ThresholdField {...props} suffix="m" />
    </>
  );
}

/** Prêt-à-porter (Figma Stock étape 6) : article, référence, prix à la pièce, alerte en pièces. */
export function ApparelFields(props: ArticleFieldsProps) {
  const { draft, errors, set } = props;
  return (
    <>
      <TextField
        label="Article"
        hint={ITEM_HINT}
        autoComplete="off"
        value={draft.fabric}
        error={errors.fabric}
        onChange={(event) => {
          set({ fabric: event.target.value });
        }}
      />
      <TextField
        label="Référence (facultatif)"
        autoComplete="off"
        value={draft.color}
        error={errors.color}
        onChange={(event) => {
          set({ color: event.target.value });
        }}
      />
      <AmountField
        label="Prix de vente à la pièce"
        value={draft.price}
        error={errors.price}
        onChange={(price) => {
          set({ price });
        }}
      />
      <ThresholdField {...props} suffix="pièces" />
    </>
  );
}
