import { TextileLength } from "../../features/sales/TextileLength";
import { usePieceWords } from "../../features/sales/saleStock";
import type { PieceWords } from "../../core/profile/pieceWords";
import { formatMoney } from "../../shared/format";
import { AmountField, QuantityStepper, SegmentedControl } from "../../shared/ui";
import type { LineCardProps } from "./LineCard";
import { basePriceOf, lineIssues, withV2Mode, type PriceKind, type V2Line } from "./saleDraft";
import { lineQuantityText } from "./saleText";

export const PRICE_KIND_LABEL = "Prix saisi";

/** « Prix au mètre », « Prix du rouleau », « Prix à la pièce » (Prêt-à-porter). */
function unitPriceLabel(line: V2Line, words: PieceWords): string {
  if (line.mode === "meter") return "Prix au mètre";
  return line.mode === "piece" ? `Prix ${words.of}` : `Prix ${words.per}`;
}

/** Libellé du compteur : « Rouleaux » (Textile), « Quantité » en pièces (Prêt-à-porter). */
function counterLabel(line: V2Line, words: PieceWords): string {
  return line.mode === "unit"
    ? "Quantité"
    : words.many.charAt(0).toUpperCase() + words.many.slice(1);
}

/** Mode, « Prix saisi », quantité (longueur, rouleaux, pièces) et prix (Textile, Prêt-à-porter). */
export function PricedFields({ line, showErrors, onChange }: LineCardProps) {
  const words = usePieceWords();
  const issues = lineIssues(line);
  const typedLength = line.length.trim() !== "";
  const lengthError = showErrors || typedLength ? issues.length : undefined;
  const priceError = showErrors ? issues.price : undefined;
  const base = basePriceOf(line);
  const unitLabel = unitPriceLabel(line, words);
  const priceKinds = [
    { value: "unit", label: unitLabel },
    { value: "total", label: "Prix total" },
  ] as const;
  const price =
    line.priceKind === "total" ? (
      <AmountField
        label="Prix total"
        hint={`Pour ${lineQuantityText(line, words) ?? "la quantité saisie"}`}
        value={line.total}
        error={priceError}
        onChange={(total) => {
          onChange({ ...line, total });
        }}
      />
    ) : (
      <AmountField
        label={unitLabel}
        hint={base === null ? undefined : `Base : ${formatMoney(base)}`}
        value={line.unitPrice}
        error={priceError}
        onChange={(unitPrice) => {
          onChange({ ...line, unitPrice });
        }}
      />
    );
  return (
    <>
      {line.mode !== "unit" && line.article.piece !== undefined && (
        <SegmentedControl<"meter" | "piece">
          label={`Vendre au mètre ou ${words.per}`}
          options={[
            { value: "meter", label: "Au mètre" },
            { value: "piece", label: words.perTitle },
          ]}
          value={line.mode === "piece" ? "piece" : "meter"}
          onChange={(mode) => {
            onChange(withV2Mode(line, mode));
          }}
        />
      )}
      {/* Libellé visible (Figma « Prix saisi ») ; le groupe garde son nom accessible. */}
      <span aria-hidden="true" className="-mb-2 text-label font-semibold text-text">
        {PRICE_KIND_LABEL}
      </span>
      <SegmentedControl<PriceKind>
        label={PRICE_KIND_LABEL}
        options={priceKinds}
        value={line.priceKind}
        onChange={(priceKind) => {
          onChange({ ...line, priceKind });
        }}
      />
      <div className="grid grid-cols-2 items-start gap-4">
        {line.mode === "meter" ? (
          <TextileLength
            line={line}
            error={lengthError}
            onChange={(next) => {
              onChange({ ...line, length: next.length });
            }}
          />
        ) : (
          <QuantityStepper
            label={counterLabel(line, words)}
            value={line.quantity}
            onChange={(quantity) => {
              onChange({ ...line, quantity });
            }}
          />
        )}
        {price}
      </div>
    </>
  );
}
