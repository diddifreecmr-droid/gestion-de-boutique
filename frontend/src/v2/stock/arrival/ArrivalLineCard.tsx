import { useId } from "react";
import { Check, X } from "lucide-react";
import { usePieceWords } from "../../../features/sales/saleStock";
import { formatMoney } from "../../../shared/format";
import {
  AmountField,
  Button,
  IconButton,
  QuantityStepper,
  SegmentedControl,
  TextField,
  type SegmentOption,
} from "../../../shared/ui";
import { LineStock } from "../../sale/LineStock";
import {
  arrivalLineIssues,
  typedQuantity,
  withArrivalMode,
  type ArrivalLine,
  type ArrivalMode,
} from "./arrivalDraft";
import { purchaseCostText, rollSegmentLabel, VALIDATE_LINE } from "./arrivalText";

export const RECEIVED_LABEL = "Quantité reçue";
export const LOT_PRICE_LABEL = "Prix du lot";
export const LOT_PRICE_HINT = "Prix total du lot";
export const MODE_LABEL = "Compter au mètre ou en rouleaux";
export const NEW_FABRIC_STOCK = "Stock : 0 m (fiche créée à l'instant)";
export const NEW_ARTICLE_STOCK = "Stock : 0 pièce (fiche créée à l'instant)";
/** Pièces reçues : le nombre seul, l'unité est écrite à côté du champ. */
export const PIECES_SUFFIX = "pièces";

export interface ArrivalLineCardProps {
  line: ArrivalLine;
  locationName: string;
  /** Coût au mètre du lot seul (sans les coûts), `null` tant que la carte est incomplète. */
  costPerMeter: number | null;
  /** Montrer ce qui manque (après « Valider l'article » ou « Valider l'arrivage »). */
  showErrors: boolean;
  onChange: (line: ArrivalLine) => void;
  onValidate: () => void;
  onRemove: () => void;
}

/**
 * Carte ouverte d'un article reçu (étape 3 ; Figma S3) : Textile « Au mètre / En rouleaux
 * (30 m) », Prêt-à-porter le nombre de pièces ; **prix du lot** (total seulement), coût d'achat
 * de l'unité contre le prix de vente, « Valider l'article ». Le ✕ qui retire l'article n'existe
 * que sur la carte ouverte.
 */
export function ArrivalLineCard(props: ArrivalLineCardProps) {
  const { line, locationName, costPerMeter, showErrors, onChange, onValidate, onRemove } = props;
  const words = usePieceWords();
  const titleId = useId();
  const { article } = line;
  const issues = arrivalLineIssues(line);
  const typed = typedQuantity(line).trim() !== "";
  const quantityError = showErrors || typed ? issues.quantity : undefined;
  const priceError = showErrors ? issues.price : undefined;
  const modes: SegmentOption<ArrivalMode>[] =
    article.measure === "piece" ? [] : [{ value: "meter", label: "Au mètre" }];
  if (article.measure === "meter" && article.rollLength !== null) {
    modes.push({ value: "roll", label: rollSegmentLabel(article.rollLength, words) });
  }
  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-4 rounded-lg bg-surface p-4 shadow-card"
    >
      <div className="flex items-start gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 id={titleId} className="m-0 text-lead font-bold text-text">
            {article.name}
          </h2>
          {article.catalog === null ? (
            <p className="m-0 text-body text-text-muted">
              {article.measure === "piece" ? NEW_ARTICLE_STOCK : NEW_FABRIC_STOCK}
            </p>
          ) : (
            <LineStock article={article.catalog} locationName={locationName} />
          )}
        </div>
        <IconButton label={`Retirer ${article.name}`} icon={X} onClick={onRemove} />
      </div>
      {modes.length > 1 && (
        <SegmentedControl<ArrivalMode>
          label={MODE_LABEL}
          options={modes}
          value={line.mode}
          onChange={(mode) => {
            onChange(withArrivalMode(line, mode));
          }}
        />
      )}
      <div className="grid grid-cols-2 items-start gap-4">
        {line.mode === "piece" && (
          <TextField
            label={RECEIVED_LABEL}
            inputMode="numeric"
            autoComplete="off"
            suffix={PIECES_SUFFIX}
            value={line.pieces}
            error={quantityError}
            onChange={(event) => {
              onChange({ ...line, pieces: event.target.value });
            }}
          />
        )}
        {line.mode === "meter" && (
          <TextField
            label={RECEIVED_LABEL}
            inputMode="decimal"
            autoComplete="off"
            suffix="m"
            hint="Au dixième, ex. 12,5"
            value={line.meters}
            error={quantityError}
            onChange={(event) => {
              onChange({ ...line, meters: event.target.value });
            }}
          />
        )}
        {line.mode === "roll" && (
          <QuantityStepper
            label={words.many.charAt(0).toUpperCase() + words.many.slice(1)}
            value={line.rolls}
            onChange={(rolls) => {
              onChange({ ...line, rolls });
            }}
          />
        )}
        <AmountField
          label={LOT_PRICE_LABEL}
          hint={LOT_PRICE_HINT}
          value={line.lotPrice}
          error={priceError}
          onChange={(lotPrice) => {
            onChange({ ...line, lotPrice });
          }}
        />
      </div>
      <p className="m-0 flex items-center justify-between gap-4 rounded-md bg-primary-soft px-4 py-3 text-body text-text-muted">
        <span className="flex flex-col">
          <span>Coût d'achat</span>
          <span className="tabular-nums">{purchaseCostText(line, costPerMeter)}</span>
        </span>
        <strong className="text-lead font-bold text-primary tabular-nums">
          {formatMoney(line.lotPrice ?? 0)}
        </strong>
      </p>
      <Button variant="secondary" fullWidth icon={Check} onClick={onValidate}>
        {VALIDATE_LINE}
      </Button>
    </section>
  );
}
