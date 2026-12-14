import { useState, type FormEvent } from "react";
import { AlertCircle, Check } from "lucide-react";
import { appCatalogAdmin } from "../../core/gateways/catalogAdminContext";
import { useServices } from "../../core/services/servicesContext";
import type { SubmitFailure } from "../../features/catalog/catalogErrors";
import { useCatalogSubmit } from "../../features/catalog/useCatalogSubmit";
import { ActionBar, Button } from "../../shared/ui";
import { useV2Profile } from "../profile/v2ProfileContext";
import { ApparelFields, TextileFields } from "./ArticleFields";
import { MotoArticleFields } from "./MotoArticleFields";
import {
  draftErrors,
  EMPTY_DRAFT,
  saveArticle,
  type ArticleDraft,
  type SavedArticle,
} from "./newArticleDraft";

export const SAVE_LABEL = "Enregistrer l'article";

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
 * vente au mètre, alerte stock bas ; Prêt-à-porter : article, référence, prix à la pièce, alerte. Un seul envoi à la fois ; le refus du serveur est annoncé
 * (`role="alert"`) et la saisie reste.
 */
export function NewArticleForm({ shopId, onSaved, initial, saveLabel }: NewArticleFormProps) {
  const gateway = appCatalogAdmin(useServices());
  const submit = useCatalogSubmit();
  const profile = useV2Profile();
  const [draft, setDraft] = useState<ArticleDraft>({ ...EMPTY_DRAFT, ...initial });
  const [checked, setChecked] = useState(false);
  const errors = checked ? draftErrors(draft, profile) : {};
  const set = (patch: Partial<ArticleDraft>) => {
    setDraft((current) => ({ ...current, ...patch }));
  };

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    setChecked(true);
    if (Object.keys(draftErrors(draft, profile)).length > 0) return;
    void submit.run(() => saveArticle(gateway, shopId, draft, profile), onSaved);
  }

  return (
    <form
      noValidate
      aria-label="Nouvel article"
      className="flex flex-col gap-4"
      onSubmit={onSubmit}
    >
      {profile.vehicleLine ? (
        <MotoArticleFields draft={draft} errors={errors} set={set} />
      ) : profile.measure === "meter" ? (
        <TextileFields draft={draft} errors={errors} set={set} />
      ) : (
        <ApparelFields draft={draft} errors={errors} set={set} />
      )}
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
