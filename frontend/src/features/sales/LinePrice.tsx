import type { ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { formatMoney } from "../../shared/format";
import { AmountField } from "../../shared/ui";
import type { PieceWords } from "../../core/profile/pieceWords";
import { pricesOf, type LineDraft } from "./draft";
import { lineTotal, type LineIssues } from "./saleChecks";
import { usePieceWords } from "./saleStock";
import { TextileLineCalc } from "./TextileLineCalc";
import { belowMinimumText } from "./warningText";

export interface LinePriceProps {
  line: LineDraft;
  issues: LineIssues | undefined;
  /** Erreur du prix, déjà filtrée par « montrer les erreurs ». */
  error: string | undefined;
  /** Ligne à quantité libre (hors Motos) : « Prix unitaire », base et minimum, total. */
  basket: boolean;
  onChange: (unitPrice: number | null) => void;
  /** Champ posé à gauche du prix, sur deux colonnes (Textile au mètre : la longueur). */
  beside?: ReactNode;
}

function priceHint(line: LineDraft): string | undefined {
  const { base, minimum } = pricesOf(line);
  const parts = [
    base === null ? null : `Base ${formatMoney(base)}`,
    minimum === null ? null : `minimum ${formatMoney(minimum)}`,
  ].filter((part): part is string => part !== null);
  return parts.length === 0 ? undefined : parts.join(" · ");
}

function priceLabel(line: LineDraft, basket: boolean, words: PieceWords): string {
  if (line.mode === "meter") return "Prix au mètre";
  if (line.mode === "piece") return `Prix ${words.of}`;
  if (basket) return "Prix unitaire";
  return line.quantity > 1 ? `Prix d'une ${line.article.unit_label}` : "Prix";
}

/**
 * Prix négocié de la ligne (QC-2 : aucune remise, le prix se discute ligne par ligne) : prix de
 * base de l'unité choisie pré-rempli et modifiable ; sous le minimum, un avertissement (la vente
 * reste possible, notée au journal, sauf accord exigé par le réglage). Textile (§ 7.5) : prix au
 * mètre ou de la pièce, et le total de la ligne calculé dessous.
 */
export function LinePrice({ line, issues, error, basket, onChange, beside }: LinePriceProps) {
  const words = usePieceWords();
  const detailed = basket || line.mode !== "unit";
  const price = (
    <AmountField
      label={priceLabel(line, basket, words)}
      value={line.unitPrice}
      error={error}
      hint={detailed ? priceHint(line) : undefined}
      onChange={onChange}
    />
  );
  return (
    <>
      {beside === undefined ? (
        price
      ) : (
        <div className="grid grid-cols-2 items-start gap-4">
          {beside}
          {price}
        </div>
      )}
      {issues?.belowMinimum !== undefined && (
        <p className="m-0 flex items-start gap-2 text-body text-warning-text">
          <AlertTriangle aria-hidden="true" className="size-6 shrink-0" />
          <span>{belowMinimumText(issues.belowMinimum, issues.approvalRequired === true)}</span>
        </p>
      )}
      {line.mode !== "unit" && <TextileLineCalc line={line} />}
      {basket && line.mode === "unit" && (
        <p className="m-0 flex items-baseline justify-between gap-4 text-body text-text">
          <span>Ligne</span>
          <strong className="text-lead font-bold tabular-nums">
            {formatMoney(lineTotal(line))}
          </strong>
        </p>
      )}
    </>
  );
}
