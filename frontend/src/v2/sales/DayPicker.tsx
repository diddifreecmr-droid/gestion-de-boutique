import { ChevronLeft, ChevronRight } from "lucide-react";
import { IconButton, TextField } from "../../shared/ui";
import { nextDay, previousDay } from "./salesDay";

export const PREVIOUS_DAY = "Jour précédent";
export const NEXT_DAY = "Jour suivant";
export const DAY_LABEL = "Jour";

/**
 * Choix du jour (parcours Ventes : « une simple liste, par jour ») : jour précédent / suivant
 * et le calendrier du téléphone ; jamais dans le futur. Une date effacée est ignorée.
 */
export function DayPicker({
  day,
  today,
  onChange,
}: {
  day: string;
  today: string;
  onChange: (day: string) => void;
}) {
  const next = nextDay(day);
  return (
    <div className="flex items-end gap-2">
      <IconButton
        label={PREVIOUS_DAY}
        icon={ChevronLeft}
        onClick={() => {
          onChange(previousDay(day));
        }}
      />
      <div className="min-w-0 flex-1">
        <TextField
          label={DAY_LABEL}
          type="date"
          max={today}
          value={day}
          onChange={(event) => {
            const chosen = event.target.value;
            if (chosen !== "" && chosen <= today) onChange(chosen);
          }}
        />
      </div>
      <IconButton
        label={NEXT_DAY}
        icon={ChevronRight}
        onClick={() => {
          if (next <= today) onChange(next);
        }}
      />
    </div>
  );
}
