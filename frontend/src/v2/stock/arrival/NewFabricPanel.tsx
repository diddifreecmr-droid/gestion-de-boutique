import { X } from "lucide-react";
import type { ArticleResponse } from "../../../core/gateways/catalogAdminContract";
import { Button } from "../../../shared/ui";
import { SaleTopBar } from "../../sale/SaleTopBar";
import { SectionHeader } from "../../ui/SectionHeader";
import { NewArticleForm } from "../NewArticleForm";
import { ARRIVAL_TITLE } from "./arrivalText";
import { useArrivalVocab } from "./arrivalVocab";

/** Titre Textile (`arrivalVocab(textile).newFileTitle`) ; à la pièce, « Nouvelle fiche article ». */
export const NEW_FABRIC_TITLE = "Nouvelle fiche tissu";
export const CREATE_AND_ADD = "Créer et ajouter à l'arrivage";
export const BACK_TO_SEARCH = "Revenir à la recherche";

export interface NewFabricPanelProps {
  shopId: string;
  /** Nom du tissu tapé dans la recherche, pré-rempli (étape 2 ter). */
  fabric: string;
  onCreated: (article: ArticleResponse) => void;
  /** ‹ et « Revenir à la recherche » : retour à la fenêtre de recherche, rien n'est créé. */
  onBack: () => void;
}

/**
 * « Créer la fiche » depuis l'arrivage (étape 2 ter ; Figma S2 ter) : le formulaire « Nouvel
 * article » (réutilisé tel quel) avec le nom du tissu rempli ; « Créer et ajouter à l'arrivage »
 * revient à l'arrivage avec la carte du tissu ouverte.
 */
export function NewFabricPanel({ shopId, fabric, onCreated, onBack }: NewFabricPanelProps) {
  const title = useArrivalVocab().newFileTitle;
  return (
    <>
      <SaleTopBar title={ARRIVAL_TITLE} onBack={onBack} />
      <section aria-label={title} className="flex flex-col gap-4">
        <SectionHeader title={title} />
        <NewArticleForm
          shopId={shopId}
          initial={{ fabric }}
          saveLabel={CREATE_AND_ADD}
          onSaved={(saved) => {
            onCreated(saved.article);
          }}
        />
        <Button variant="ghost" icon={X} onClick={onBack}>
          {BACK_TO_SEARCH}
        </Button>
      </section>
    </>
  );
}
