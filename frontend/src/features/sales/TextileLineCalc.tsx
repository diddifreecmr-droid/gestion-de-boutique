import type { PieceWords } from "../../core/profile/pieceWords";
import { formatMoney } from "../../shared/format";
import type { LineDraft } from "./draft";
import { lineTenths, lineTotal } from "./lineQuantity";
import { usePieceWords } from "./saleStock";
import { metersText, piecesText } from "./textile";

/** « 3 m » ou « 2 rouleaux » ; `null` tant que la longueur saisie n'est pas lisible. */
function quantityText(line: LineDraft, words: PieceWords): string | null {
  if (line.mode === "piece") return piecesText(line.quantity, words);
  if (line.mode !== "meter") {
    throw new Error(`« ${line.article.name} » : ligne à l'unité dans le calcul Textile`);
  }
  const tenths = lineTenths(line);
  return tenths === null ? null : metersText(tenths);
}

/**
 * Total d'une ligne Textile (design-system § 9.3) : bandeau `primary-soft` qui montre le calcul
 * (« 3 m × 1 500 FCFA ») puis le total en `primary`. Sans longueur lisible ni prix, le calcul
 * se tait et le total reste à 0.
 */
export function TextileLineCalc({ line }: { line: LineDraft }) {
  const words = usePieceWords();
  const quantity = quantityText(line, words);
  const calc =
    quantity === null || line.unitPrice === null
      ? null
      : `${quantity} × ${formatMoney(line.unitPrice)}`;
  return (
    <p className="m-0 flex items-center justify-between gap-4 rounded-md bg-primary-soft px-4 py-3 text-body text-text-muted">
      <span className="flex flex-col">
        <span>Ligne</span>
        {calc !== null && <span className="tabular-nums">{calc}</span>}
      </span>
      <strong className="text-lead font-bold text-primary tabular-nums">
        {formatMoney(lineTotal(line))}
      </strong>
    </p>
  );
}
