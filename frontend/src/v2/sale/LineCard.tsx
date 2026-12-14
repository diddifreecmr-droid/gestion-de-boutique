import { useId } from "react";
import { Check, X } from "lucide-react";
import { usePieceWords } from "../../features/sales/saleStock";
import { formatMoney } from "../../shared/format";
import { Button, IconButton } from "../../shared/ui";
import { useV2Profile } from "../profile/v2ProfileContext";
import { lineIssues, type V2Line } from "./saleDraft";
import { lineCalc } from "./saleText";
import { LineNote } from "./LineNote";
import { LineStock } from "./LineStock";
import { PricedFields } from "./PricedFields";
import { VehicleFields } from "./VehicleFields";
import { vehicleQuantity, vehicleSubtitle } from "./vehicleLine";

export { PRICE_KIND_LABEL } from "./PricedFields";
export const VALIDATE_LINE = "Valider l'article";

export interface LineCardProps {
  line: V2Line;
  locationName: string;
  /** Montrer ce qui manque (après « Valider l'article » ou « Valider la vente »). */
  showErrors: boolean;
  onChange: (line: V2Line) => void;
  onValidate: () => void;
  onRemove: () => void;
}

/**
 * Total de la ligne (Figma « Calcul ») : bandeau primary-soft, calcul puis montant en primary ;
 * une moto : « Ligne · 1 moto », puis couleur et châssis.
 */
function LineCalc({ line }: { line: V2Line }) {
  const words = usePieceWords();
  const { counted } = useV2Profile();
  const calc = lineCalc(line, words);
  const head = line.vehicle ? `Ligne · ${vehicleQuantity(line, counted)}` : "Ligne";
  const detail = line.vehicle ? vehicleSubtitle(line) : calc.detail;
  return (
    <p className="m-0 flex items-center justify-between gap-4 rounded-md bg-primary-soft px-4 py-3 text-body text-text-muted">
      <span className="flex flex-col">
        <span>{head}</span>
        {detail !== null && <span className="tabular-nums">{detail}</span>}
      </span>
      <strong className="text-lead font-bold text-primary tabular-nums">
        {formatMoney(calc.total)}
      </strong>
    </p>
  );
}

/**
 * Carte ouverte d'un article (étape 3) : « Au mètre / Au rouleau », « Prix saisi » (au mètre ou
 * total, jamais les deux), longueur ou nombre de rouleaux (de pièces en Prêt-à-porter), prix,
 * « Détail » (Prêt-à-porter) ; une moto : couleur, châssis, prix total ; calcul, « Valider
 * l'article ».
 * Le ✕ qui retire l'article n'existe que sur la carte ouverte (étape 5 bis).
 */
export function LineCard(props: LineCardProps) {
  const { line, locationName, showErrors, onChange, onValidate, onRemove } = props;
  const profile = useV2Profile();
  const titleId = useId();
  const title = line.article.name;
  const issues = lineIssues(line);
  const noteError = showErrors || line.note !== "" ? issues.note : undefined;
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
      {line.vehicle ? (
        <VehicleFields line={line} issues={issues} showErrors={showErrors} onChange={onChange} />
      ) : (
        <PricedFields {...props} />
      )}
      {profile.lineNote && <LineNote line={line} error={noteError} onChange={onChange} />}
      <LineCalc line={line} />
      <Button variant="secondary" fullWidth icon={Check} onClick={onValidate}>
        {VALIDATE_LINE}
      </Button>
    </section>
  );
}
