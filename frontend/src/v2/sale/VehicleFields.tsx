import { formatMoney } from "../../shared/format";
import { AmountField, TextField } from "../../shared/ui";
import { useV2Profile } from "../profile/v2ProfileContext";
import { SelectField } from "../ui/SelectField";
import type { LineIssues, V2Line } from "./saleDraft";
import {
  CHASSIS_HINT,
  CHASSIS_LABEL,
  COLOR_HINT,
  COLOR_LABEL,
  COLOR_NONE,
  unitOf,
  withChassis,
  withColor,
} from "./vehicleLine";

export const VEHICLE_PRICE_LABEL = "Prix total";

export interface VehicleFieldsProps {
  line: V2Line;
  issues: LineIssues;
  showErrors: boolean;
  onChange: (line: V2Line) => void;
}

/**
 * Champs de la carte d'une moto (Figma Motos E3, E3b) : couleur (choix), numéro de châssis
 * (facultatif, unique s'il est saisi), prix total pré-rempli au prix de base et libre — ni
 * quantité (toujours 1) ni « Prix saisi », ni numéro de moteur.
 */
export function VehicleFields({ line, issues, showErrors, onChange }: VehicleFieldsProps) {
  const { colors } = useV2Profile();
  const { color, chassis } = unitOf(line);
  const base = line.article.base_price;
  return (
    <>
      <SelectField
        label={COLOR_LABEL}
        hint={COLOR_HINT}
        error={showErrors ? issues.color : undefined}
        placeholder={COLOR_NONE}
        options={colors}
        value={color}
        onChange={(next) => {
          onChange(withColor(line, next));
        }}
      />
      <TextField
        label={CHASSIS_LABEL}
        hint={CHASSIS_HINT}
        error={showErrors || chassis !== "" ? issues.chassis : undefined}
        autoCapitalize="characters"
        autoComplete="off"
        value={chassis}
        onChange={(event) => {
          onChange(withChassis(line, event.target.value));
        }}
      />
      <AmountField
        label={VEHICLE_PRICE_LABEL}
        hint={base === null ? undefined : `Base : ${formatMoney(base)} · modifiable`}
        value={line.total}
        error={showErrors ? issues.price : undefined}
        onChange={(total) => {
          onChange({ ...line, total });
        }}
      />
    </>
  );
}
