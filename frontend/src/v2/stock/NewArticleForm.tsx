import { useState, type FormEvent } from "react";
import { AlertCircle, Check } from "lucide-react";
import { appCatalogAdmin } from "../../core/gateways/catalogAdminContext";
import { useActivePieceWords } from "../../core/profile/activeProfile";
import { useServices } from "../../core/services/servicesContext";
import type { SubmitFailure } from "../../features/catalog/catalogErrors";
import { useCatalogSubmit } from "../../features/catalog/useCatalogSubmit";
import { ActionBar, AmountField, Button, TextField } from "../../shared/ui";
import {
  draftErrors,
  EMPTY_DRAFT,
  saveArticle,
  type ArticleDraft,
  type SavedArticle,
} from "./newArticleDraft";

export const SAVE_LABEL = "Enregistrer l'article";
export const FABRIC_HINT = "Un tissu existant ou un nouveau nom";
export const THRESHOLD_HINT = "Pastille « Stock bas » sous cette quantité";

/** Refus du serveur en une phrase ; un conflit de version est impossible à la création. */
function failureText(failure: SubmitFailure): string {
  switch (failure.kind) {
    case "duplicate":
      return `Cet article existe déjà : ${failure.existingName}`;
    case "conflict":
      throw new Error("Une création ne peut pas produire de conflit de version");
    case "message":
      return failure.text;
  }
}

export interface NewArticleFormProps {
  shopId: string;
  onSaved: (saved: SavedArticle) => void;
  /** Champs pré-remplis (l'arrivage apporte le nom du tissu tapé, étape 2 ter). */
  initial?: Partial<ArticleDraft>;
  /** Libellé du bouton d'envoi ; « Enregistrer l'article » par défaut. */
  saveLabel?: string;
}

/**
 * Formulaire « Nouvel article » (Figma S6) : tissu, couleur, longueur d'un rouleau, prix de
 * vente au mètre, alerte stock bas. Un seul envoi à la fois ; le refus du serveur est annoncé
 * (`role="alert"`) et la saisie reste.
 */
export function NewArticleForm({ shopId, onSaved, initial, saveLabel }: NewArticleFormProps) {
  const gateway = appCatalogAdmin(useServices());
  const submit = useCatalogSubmit();
  const words = useActivePieceWords();
  const [draft, setDraft] = useState<ArticleDraft>({ ...EMPTY_DRAFT, ...initial });
  const [checked, setChecked] = useState(false);
  const errors = checked ? draftErrors(draft) : {};
  const set = (patch: Partial<ArticleDraft>) => {
    setDraft((current) => ({ ...current, ...patch }));
  };

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    setChecked(true);
    if (Object.keys(draftErrors(draft)).length > 0) return;
    void submit.run(() => saveArticle(gateway, shopId, draft), onSaved);
  }

  return (
    <form
      noValidate
      aria-label="Nouvel article"
      className="flex flex-col gap-4"
      onSubmit={onSubmit}
    >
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
      <TextField
        label="Alerte stock bas (facultatif)"
        hint={THRESHOLD_HINT}
        inputMode="decimal"
        autoComplete="off"
        suffix="m"
        value={draft.threshold}
        error={errors.threshold}
        onChange={(event) => {
          set({ threshold: event.target.value });
        }}
      />
      {submit.failure !== null && (
        <p role="alert" className="m-0 flex items-start gap-1 text-body text-danger-text">
          <AlertCircle aria-hidden="true" className="size-6 shrink-0" />
          <span>{failureText(submit.failure)}</span>
        </p>
      )}
      <ActionBar fixed={false}>
        <Button type="submit" size="lg" fullWidth icon={Check} loading={submit.pending}>
          {saveLabel ?? SAVE_LABEL}
        </Button>
      </ActionBar>
    </form>
  );
}
