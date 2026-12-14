import { useId } from "react";
import { Check, X } from "lucide-react";
import { usePieceWords } from "../../features/sales/saleStock";
import { TextileLength } from "../../features/sales/TextileLength";
import { formatMoney } from "../../shared/format";
import {
  AmountField,
  Button,
  IconButton,
  QuantityStepper,
  SegmentedControl,
} from "../../shared/ui";
import type { PieceWords } from "../../core/profile/pieceWords";
import { useV2Profile } from "../profile/v2ProfileContext";
import { basePriceOf, lineIssues, withV2Mode, type PriceKind, type V2Line } from "./saleDraft";
import { lineCalc, lineQuantityText } from "./saleText";
import { LineNote } from "./LineNote";
import { LineStock } from "./LineStock";

export const VALIDATE_LINE = "Valider l'article";
export const PRICE_KIND_LABEL = "Prix saisi";

export interface LineCardProps {
  line: V2Line;
  locationName: string;
  /** Montrer ce qui manque (après « Valider l'article » ou « Valider la vente »). */
  showErrors: boolean;
  onChange: (line: V2Line) => void;
  onValidate: () => void;
  onRemove: () => void;
}

/** Total de la ligne (Figma « Calcul ») : bandeau primary-soft, calcul puis montant en primary. */
function LineCalc({ line }: { line: V2Line }) {
  const words = usePieceWords();
  const calc = lineCalc(line, words);
  return (
    <p className="m-0 flex items-center justify-between gap-4 rounded-md bg-primary-soft px-4 py-3 text-body text-text-muted">
      <span className="flex flex-col">
        <span>Ligne</span>
        {calc.detail !== null && <span className="tabular-nums">{calc.detail}</span>}
      </span>
      <strong className="text-lead font-bold text-primary tabular-nums">
        {formatMoney(calc.total)}
      </strong>
    </p>
  );
}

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

/**
 * Carte ouverte d'un article (étape 3) : « Au mètre / Au rouleau », « Prix saisi » (au mètre ou
 * total, jamais les deux), longueur ou nombre de rouleaux (de pièces en Prêt-à-porter), prix,
 * « Détail » (Prêt-à-porter), calcul, « Valider l'article ».
 * Le ✕ qui retire l'article n'existe que sur la carte ouverte (étape 5 bis).
 */
export function LineCard(props: LineCardProps) {
  const { line, locationName, showErrors, onChange, onValidate, onRemove } = props;
  const words = usePieceWords();
  const profile = useV2Profile();
  const titleId = useId();
  const title = line.article.name;
  const issues = lineIssues(line);
  const typedLength = line.length.trim() !== "";
  const lengthError = showErrors || typedLength ? issues.length : undefined;
  const priceError = showErrors ? issues.price : undefined;
  const noteError = showErrors || line.note !== "" ? issues.note : undefined;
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
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-4 rounded-lg bg-surface p-4 shadow-card"
    >
      <div className="flex items-start gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 id={titleId} className="m-0 text-lead font-bold text-text">
            {title}
          </h2>
          <LineStock article={line.article} locationName={locationName} />
        </div>
        <IconButton label={`Retirer ${title}`} icon={X} onClick={onRemove} />
      </div>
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
      {profile.lineNote && <LineNote line={line} error={noteError} onChange={onChange} />}
      <LineCalc line={line} />
      <Button variant="secondary" fullWidth icon={Check} onClick={onValidate}>
        {VALIDATE_LINE}
      </Button>
    </section>
  );
}
