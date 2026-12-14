/**
 * « Ajouter un article » en Prêt-à-porter (pret-a-porter.md ; Figma Stock étape 6) : nom de
 * l'article, référence facultative, prix de vente à la pièce, alerte stock bas facultative (en
 * pièces). La référence nomme la déclinaison : l'article créé s'appelle « Chemise homme — Gris »
 * et se range sous « Chemise homme » dans la liste du stock, comme les couleurs d'un tissu.
 * Création par `POST /articles` (unité Pièce du profil) ; le serveur reste juge.
 */
import type {
  ArticleCreateRequest,
  CatalogAdminGateway,
} from "../../core/gateways/catalogAdminContract";
import { thresholdError, thresholdValue } from "../../features/catalog/extraValues";
import type { ArticleDraft, DraftErrors, SavedArticle } from "./newArticleDraft";

export const ITEM_REQUIRED = "Indiquez le nom de l'article";
export const PIECE_PRICE_REQUIRED = "Indiquez le prix de vente à la pièce";
const SEPARATOR = " — ";

/** `fabric` porte le nom de l'article, `color` la référence (facultative). */
export function apparelErrors(draft: ArticleDraft): DraftErrors {
  const errors: DraftErrors = {};
  if (draft.fabric.trim() === "") errors.fabric = ITEM_REQUIRED;
  if (draft.price === null) errors.price = PIECE_PRICE_REQUIRED;
  const threshold = thresholdError(draft.threshold);
  if (threshold !== undefined) errors.threshold = threshold;
  return errors;
}

/** « Chemise homme — Gris », ou le nom seul sans référence. */
export function apparelName(draft: ArticleDraft): string {
  const name = draft.fabric.trim();
  const reference = draft.color.trim();
  return reference === "" ? name : `${name}${SEPARATOR}${reference}`;
}

/** Corps envoyé ; à n'appeler qu'après `apparelErrors` vide (fail-fast sinon). */
export function apparelBody(draft: ArticleDraft): ArticleCreateRequest {
  if (draft.price === null) {
    throw new Error("apparelBody : prix absent (vérifiez les erreurs avant l'envoi)");
  }
  return {
    fields: { name: apparelName(draft) },
    base_price: draft.price,
    alert_threshold: thresholdValue(draft.threshold),
  };
}

export async function saveApparelArticle(
  gateway: CatalogAdminGateway,
  shopId: string,
  draft: ArticleDraft,
): Promise<SavedArticle> {
  const article = await gateway.createArticle(shopId, apparelBody(draft));
  return { name: article.display_name, reusedFabric: false, article };
}
