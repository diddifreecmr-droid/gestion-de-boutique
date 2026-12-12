/** Adresses de l'interface Textile v2 (`/v2/s/:shopId/…`), à côté de la v1 (spec v2 § 2). */

export const V2_ROOT = "/v2/s/:shopId";

/** Segments des écrans enfants de la coquille v2. */
export const V2_SEGMENTS = {
  sales: "ventes",
  newSale: "vente/nouvelle",
  stock: "stock",
  stockArrival: "stock/arrivage",
  stockInventory: "stock/inventaire",
  stockNewArticle: "stock/nouvel-article",
  credit: "creances",
  more: "plus",
  dashboard: "tableau-de-bord",
} as const;

/** Adresse d'un écran v2 de la boutique ; sans segment : l'accueil. */
export function v2Path(shopId: string, segment = ""): string {
  if (shopId.trim() === "") throw new Error("v2Path : shopId vide");
  return segment === "" ? `/v2/s/${shopId}` : `/v2/s/${shopId}/${segment}`;
}
