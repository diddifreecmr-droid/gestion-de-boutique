import type { CatalogArticle } from "../../core/gateways/catalogContract";
import { meterStock, unitStock } from "../../features/sales/draft";
import { statusOf, usePieceWords } from "../../features/sales/saleStock";
import { StockStatusBadge } from "../../features/sales/StockStatusBadge";
import { stockText } from "../../features/sales/textile";
import { countAmount, type CountNoun } from "../profile/amounts";
import { useV2Profile } from "../profile/v2ProfileContext";

/** « 54,9 m (≈ 10 rouleaux) » au mètre, « 105 pièces » ou « 3 motos » à l'unité. */
function stockAmount(
  article: CatalogArticle,
  words: ReturnType<typeof usePieceWords>,
  noun: CountNoun,
): string {
  if (article.sale_mode === "unit") return countAmount(String(unitStock(article)), noun);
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
  const { counted } = useV2Profile();
  if (article.available === null) {
    return (
      <p className="m-0 flex items-center gap-2 text-body text-text-muted">
        Stock : <StockStatusBadge status={statusOf(article, true)} />
      </p>
    );
  }
  return (
    <p className="m-0 text-body text-text-muted">
      Stock à {locationName} : {stockAmount(article, words, counted)}
    </p>
  );
}
