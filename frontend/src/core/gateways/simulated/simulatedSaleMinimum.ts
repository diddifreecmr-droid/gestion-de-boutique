/**
 * Vente simulée sous le prix minimum sans accord exigé : avertissements comme l'API, et
 * consommation de la demande d'accord jointe (usage unique). Séparé de
 * `simulatedPriceRequests.ts` pour la règle des 200 lignes.
 */
import { linePriceOf, type RecordSaleCommand, type SaleWarning } from "../salesContract";
import { requireArticle, type World } from "./world";

/**
 * Accord non exigé : un avertissement par ligne d'un vendeur sous le minimum (comme l'API) ;
 * prix libre (`free_price`, v2 Motos) : aucun.
 */
export function minimumWarnings(
  world: World,
  shopId: string,
  command: RecordSaleCommand,
): SaleWarning[] {
  if (command.free_price === true) return [];
  if (world.options.roleIn(shopId) === "owner" || world.settings.minPriceRequiresApproval)
    return [];
  return command.lines.flatMap((line, index) => {
    const article = requireArticle(world, line.article_id);
    if (linePriceOf(line).unit_price >= article.min_price) return [];
    const min = String(article.min_price).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
    return [
      {
        code: "PRICE_BELOW_MINIMUM",
        message: `Prix inférieur au minimum de ${min} FCFA`,
        details: { article_id: article.id, line: index + 1, min_price: article.min_price },
      },
    ];
  });
}

/** La vente enregistrée consomme la demande (usage unique). */
export function consumeApproval(world: World, command: RecordSaleCommand, saleId: string): void {
  const id = command.price_request_id;
  const request = id === null || id === undefined ? undefined : world.priceRequests.get(id);
  if (request !== undefined) world.priceRequests.set(request.id, { ...request, sale_id: saleId });
}
