import type { SaleLocation } from "../../../core/gateways/catalogContract";
import { ArticleSearchDialog } from "../../sale/ArticleSearchDialog";
import { arrivalArticleOf, type ArrivalArticle, type ArrivalLine } from "./arrivalDraft";
import { createFabricLabel, fabricNameOf } from "./arrivalText";
import { useArrivalVocab } from "./arrivalVocab";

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
  const vocab = useArrivalVocab();
  return (
    <ArticleSearchDialog
      title={vocab.addItem}
      shopId={shopId}
      locationId={location.id}
      locationName={location.name}
      excluded={lines.map((line) => line.article.id)}
      onPick={(article) => {
        onPick(arrivalArticleOf(article, vocab.measure));
      }}
      onClose={onClose}
      onCreate={{
        label: (query) => createFabricLabel(query, vocab),
        run: (query) => {
          onCreate(fabricNameOf(query));
        },
      }}
    />
  );
}
