import type { CatalogArticle } from "../../core/gateways/catalogContract";
import { meterStock, unitStock } from "../../features/sales/draft";
import { statusOf, usePieceWords } from "../../features/sales/saleStock";
import { StockStatusBadge } from "../../features/sales/StockStatusBadge";
import { stockText } from "../../features/sales/textile";
import { piecesAmount } from "../profile/amounts";

/** « 54,9 m (≈ 10 rouleaux) » au mètre, « 105 pièces » à l'unité. */
function stockAmount(article: CatalogArticle, words: ReturnType<typeof usePieceWords>): string {
  if (article.sale_mode === "unit") return piecesAmount(String(unitStock(article)));
  return stockText(meterStock(article), article.piece_length_m, words);
}

/** Stock sous le nom de l'article : chiffre du lieu (gérant) ou pastille seule (vendeur). */
export function LineStock({
  article,
  locationName,
}: {
  article: CatalogArticle;
  locationName: string;
}) {
  const words = usePieceWords();
  if (article.available === null) {
    return (
      <p className="m-0 flex items-center gap-2 text-body text-text-muted">
        Stock : <StockStatusBadge status={statusOf(article, true)} />
      </p>
    );
  }
  return (
    <p className="m-0 text-body text-text-muted">
      Stock à {locationName} : {stockAmount(article, words)}
    </p>
  );
}
