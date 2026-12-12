/**
 * Appel v2 propre à l'inventaire non aveugle (spec v2 § 3, T9) : l'aperçu des écarts
 * (`POST /inventories/{id}/preview`, rien n'est écrit). Le reste du parcours (ouverture,
 * comptages, validation, abandon) passe par la passerelle Stock existante (`createHttpStock`).
 */
import type { components } from "../../../core/api/schema.gen";
import type { AppServices } from "../../../core/services/createServices";

type Schemas = components["schemas"];

export type InventoryPreview = Schemas["InventoryPreviewResponse"];
export type PreviewLine = Schemas["PreviewLineResponse"];
export type PreviewCount = Schemas["PreviewEntry"];

const PREVIEW = "/api/v1/shops/{shop_id}/inventories/{inventory_id}/preview";

/** Écarts calculés par le serveur pour les lignes modifiées (la vérité affichée en 5 bis). */
export function previewInventory(
  { api, session }: AppServices,
  shopId: string,
  inventoryId: string,
  counts: readonly PreviewCount[],
): Promise<InventoryPreview> {
  if (counts.length === 0) throw new Error("Aperçu d'inventaire sans aucune ligne modifiée");
  return session.authorized((token) =>
    api.post(PREVIEW, {
      token,
      params: { shop_id: shopId, inventory_id: inventoryId },
      body: { counts: [...counts] },
    }),
  );
}
