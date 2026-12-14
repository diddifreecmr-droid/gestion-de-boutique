/**
 * « Ajouter un article » (docs/parcours/stock.md, étape 6) : tissu, couleur, longueur d'un
 * rouleau, prix de vente au mètre, alerte stock bas. Le serveur crée l'article « Tissu —
 * Couleur » (`POST /articles/fabrics`) ; si le tissu existe déjà, la couleur lui est ajoutée
 * (`POST /articles/fabrics/{tissu}/colors`) et reprend ses réglages. Ces règles disent tout de
 * suite quoi corriger ; le serveur reste juge. Prêt-à-porter : `apparelArticle.ts` (même
 * brouillon, `fabric` = nom de l'article, `color` = référence) ; Motos : `motoArticle.ts`.
 */
import { ApiError } from "../../core/api/errors";
import type {
  ArticleResponse,
  CatalogAdminGateway,
  FabricCreateRequest,
  FabricResponse,
} from "../../core/gateways/catalogAdminContract";
import { thresholdError, thresholdValue } from "../../features/catalog/extraValues";
import { colorOf } from "../../features/catalog/fabricGroups";
import type { V2Profile } from "../profile/v2Profile";
import { apparelErrors, saveApparelArticle } from "./apparelArticle";
import type { CreatedArticle } from "./createdArticle";
import { motoErrors, saveMotoArticle } from "./motoArticle";

export interface ArticleDraft {
  fabric: string;
  color: string;
  /** Longueur d'un rouleau en mètres (« 30 », « 25,5 ») ; vide : tissu vendu au mètre seulement. */
  rollLength: string;
  /** Prix de vente au mètre (FCFA). */
  price: number | null;
  /** Seuil « Stock bas » en mètres ; vide : le seuil de la boutique. */
  threshold: string;
}

export const EMPTY_DRAFT: ArticleDraft = {
  fabric: "",
  color: "",
  rollLength: "",
  price: null,
  threshold: "",
};

export type DraftErrors = Partial<Record<keyof ArticleDraft, string>>;

export const FABRIC_REQUIRED = "Indiquez le nom du tissu";
export const COLOR_REQUIRED = "Indiquez le nom de la couleur";
export const LENGTH_INVALID = "Longueur en mètres, par exemple 30 ou 25,5";
export const PRICE_REQUIRED = "Indiquez le prix de vente au mètre";

const LENGTH = /^\d+([.,]\d{1,2})?$/;

export function draftErrors(draft: ArticleDraft, profile: V2Profile): DraftErrors {
  if (profile.vehicleLine) return motoErrors(draft);
  if (profile.measure === "piece") return apparelErrors(draft);
  const errors: DraftErrors = {};
  if (draft.fabric.trim() === "") errors.fabric = FABRIC_REQUIRED;
  if (draft.color.trim() === "") errors.color = COLOR_REQUIRED;
  const length = draft.rollLength.trim();
  if (length !== "" && (!LENGTH.test(length) || Number(length.replace(",", ".")) <= 0)) {
    errors.rollLength = LENGTH_INVALID;
  }
  if (draft.price === null) errors.price = PRICE_REQUIRED;
  const threshold = thresholdError(draft.threshold);
  if (threshold !== undefined) errors.threshold = threshold;
  return errors;
}

/** Corps envoyé ; à n'appeler qu'après `draftErrors` vide (fail-fast sinon). */
export function draftBody(draft: ArticleDraft): FabricCreateRequest {
  if (draft.price === null) {
    throw new Error("draftBody : prix absent (vérifiez draftErrors avant l'envoi)");
  }
  const length = draft.rollLength.trim();
  return {
    fabric: draft.fabric.trim(),
    colors: [draft.color.trim()],
    roll_length_m: length === "" ? null : length.replace(",", "."),
    meter_only: length === "",
    alert_threshold: thresholdValue(draft.threshold),
    base_price: draft.price,
  };
}

/** Le tissu existe déjà (409 `DUPLICATE`, contrainte `article_fabric`) : on lui ajoute la couleur. */
export function isExistingFabric(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.code === "DUPLICATE" &&
    error.details["constraint"] === "article_fabric"
  );
}

/** Article servi de la couleur demandée ; une réponse sans elle est une rupture de contrat. */
function createdItem(response: FabricResponse, color: string): ArticleResponse {
  const wanted = color.trim().toLocaleLowerCase("fr");
  const item = response.items.find((one) => colorOf(one).toLocaleLowerCase("fr") === wanted);
  if (item === undefined) {
    throw new Error(`Couleur « ${color.trim()} » absente de la réponse du serveur`);
  }
  return item;
}

/** Article enregistré, avec la fiche servie (l'arrivage ouvre sa carte, étape 2 ter). */
export interface SavedArticle extends CreatedArticle {
  article: ArticleResponse;
}

export async function saveArticle(
  gateway: CatalogAdminGateway,
  shopId: string,
  draft: ArticleDraft,
  profile: V2Profile,
): Promise<SavedArticle> {
  if (profile.vehicleLine) return saveMotoArticle(gateway, shopId, draft);
  if (profile.measure === "piece") return saveApparelArticle(gateway, shopId, draft);
  const body = draftBody(draft);
  try {
    const created = await gateway.createFabric(shopId, body);
    const article = createdItem(created, draft.color);
    return { name: article.display_name, reusedFabric: false, article };
  } catch (error) {
    if (!isExistingFabric(error)) throw error;
    const added = await gateway.addColors(shopId, body.fabric, body.colors);
    const article = createdItem(added, draft.color);
    return { name: article.display_name, reusedFabric: true, article };
  }
}
