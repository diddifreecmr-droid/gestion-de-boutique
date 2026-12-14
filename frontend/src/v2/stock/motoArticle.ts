/**
 * « Ajouter un article » en Motos (docs/parcours/motos.md « Stock ») : marque, modèle,
 * cylindrée facultative, prix de vente par moto ; ni catégorie, ni pastille, ni longueur ; le
 * coût vient des arrivages (comme le Prêt-à-porter). Même brouillon que le Textile : `fabric`
 * porte la marque, `color` le modèle, `rollLength` la cylindrée. Création par `POST /articles`
 * (champs `brand`, `model`, `engine_cc` du profil) ; le serveur reste juge.
 */
import type {
  ArticleCreateRequest,
  CatalogAdminGateway,
} from "../../core/gateways/catalogAdminContract";
import type { ArticleDraft, DraftErrors, SavedArticle } from "./newArticleDraft";

export const BRAND_REQUIRED = "Indiquez la marque";
export const MODEL_REQUIRED = "Indiquez le modèle";
export const ENGINE_INVALID = "Cylindrée en cm³, un nombre entier (ex. 125)";
export const MOTO_PRICE_REQUIRED = "Indiquez le prix de vente";

const CC = /^\d{1,5}$/;

export function motoErrors(draft: ArticleDraft): DraftErrors {
  const errors: DraftErrors = {};
  if (draft.fabric.trim() === "") errors.fabric = BRAND_REQUIRED;
  if (draft.color.trim() === "") errors.color = MODEL_REQUIRED;
  const cc = draft.rollLength.trim();
  if (cc !== "" && (!CC.test(cc) || Number(cc) <= 0)) errors.rollLength = ENGINE_INVALID;
  if (draft.price === null) errors.price = MOTO_PRICE_REQUIRED;
  return errors;
}

/** Corps envoyé ; à n'appeler qu'après `motoErrors` vide (fail-fast sinon). */
export function motoBody(draft: ArticleDraft): ArticleCreateRequest {
  if (draft.price === null) {
    throw new Error("motoBody : prix absent (vérifiez les erreurs avant l'envoi)");
  }
  const cc = draft.rollLength.trim();
  return {
    fields: {
      brand: draft.fabric.trim(),
      model: draft.color.trim(),
      ...(cc === "" ? {} : { engine_cc: Number(cc) }),
    },
    base_price: draft.price,
  };
}

export async function saveMotoArticle(
  gateway: CatalogAdminGateway,
  shopId: string,
  draft: ArticleDraft,
): Promise<SavedArticle> {
  const article = await gateway.createArticle(shopId, motoBody(draft));
  return { name: article.display_name, reusedFabric: false, article };
}
