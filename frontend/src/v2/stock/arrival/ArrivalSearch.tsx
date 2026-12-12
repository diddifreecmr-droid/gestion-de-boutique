import type { SaleLocation } from "../../../core/gateways/catalogContract";
import { ArticleSearchDialog } from "../../sale/ArticleSearchDialog";
import { arrivalArticleOf, type ArrivalArticle, type ArrivalLine } from "./arrivalDraft";
import { ADD_FABRIC, createFabricLabel, fabricNameOf } from "./arrivalText";

export interface ArrivalSearchProps {
  shopId: string;
  location: SaleLocation;
  /** Tissus déjà dans l'arrivage : non proposés. */
  lines: readonly ArrivalLine[];
  onPick: (article: ArrivalArticle) => void;
  /** « Nouveau tissu ? Créer la fiche « … » » : le nom tapé, sans espaces autour. */
  onCreate: (fabric: string) => void;
  onClose: () => void;
}

/**
 * « Ajouter un tissu » (étapes 2, 2 bis ; Figma S2) : la fenêtre de recherche de la vente,
 * telle quelle (stock du lieu, prix de vente au mètre), avec en dernière ligne la création de
 * la fiche d'un tissu introuvable.
 */
export function ArrivalSearch(props: ArrivalSearchProps) {
  const { shopId, location, lines, onPick, onCreate, onClose } = props;
  return (
    <ArticleSearchDialog
      title={ADD_FABRIC}
      shopId={shopId}
      locationId={location.id}
      locationName={location.name}
      excluded={lines.map((line) => line.article.id)}
      onPick={(article) => {
        onPick(arrivalArticleOf(article));
      }}
      onClose={onClose}
      onCreate={{
        label: createFabricLabel,
        run: (query) => {
          onCreate(fabricNameOf(query));
        },
      }}
    />
  );
}
