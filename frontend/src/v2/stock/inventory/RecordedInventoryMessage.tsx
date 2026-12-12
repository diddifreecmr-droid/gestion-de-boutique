import { CircleCheck } from "lucide-react";
import { recordedInventoryText } from "./inventoryText";
import type { RecordedInventory } from "./recordedInventory";

/** Bandeau de la liste du stock (étape 5 ter, Figma S5 ter) : articles corrigés et leurs noms. */
export function RecordedInventoryMessage({ recorded }: { recorded: RecordedInventory }) {
  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-lg bg-success-soft p-4 text-success-text"
    >
      <CircleCheck aria-hidden="true" className="size-6 shrink-0" />
      <p className="m-0 flex flex-col">
        <span className="text-label font-semibold">{recordedInventoryText(recorded.corrected)}</span>
        {recorded.names.length > 0 && (
          <span className="text-body">{`${recorded.names.join(", ")}.`}</span>
        )}
      </p>
    </div>
  );
}
