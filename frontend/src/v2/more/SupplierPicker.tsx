import { ListCard, ListCardRow, TextField } from "../../shared/ui";
import type { SupplierAccount } from "./moreDeps";
import { pickOf, suggestionsFor, type SupplierPick } from "./supplierPick";
import {
  NO_SUPPLIER_FOUND,
  SUGGESTIONS_LABEL,
  SUPPLIER_LABEL,
  SUPPLIER_PLACEHOLDER,
} from "./supplierText";

export interface SupplierPickerProps {
  /** Tous les fournisseurs actifs de la boutique (déjà lus par la liste). */
  suppliers: readonly SupplierAccount[];
  value: SupplierPick;
  onChange: (pick: SupplierPick) => void;
  error?: string | undefined;
}

/**
 * Champ « Fournisseur » (P3) avec propositions : les fournisseurs de la boutique dont le nom
 * contient la saisie ; toucher une proposition retient le fournisseur et montre son reste dû.
 */
export function SupplierPicker({ suppliers, value, onChange, error }: SupplierPickerProps) {
  const items = value.chosen === null ? suggestionsFor(suppliers, value.name) : [];
  const nothing = value.chosen === null && value.name.trim() !== "" && items.length === 0;
  return (
    <div className="flex flex-col gap-2">
      <TextField
        label={SUPPLIER_LABEL}
        placeholder={SUPPLIER_PLACEHOLDER}
        autoComplete="off"
        value={value.name}
        error={error}
        onChange={(event) => {
          onChange({ name: event.target.value, chosen: null });
        }}
      />
      {nothing && <p className="m-0 text-body text-text-muted">{NO_SUPPLIER_FOUND}</p>}
      {items.length > 0 && (
        <ListCard label={SUGGESTIONS_LABEL}>
          {items.map((supplier) => (
            <ListCardRow
              key={supplier.id}
              title={supplier.name}
              amount={supplier.balance}
              onOpen={() => {
                onChange(pickOf(supplier));
              }}
            />
          ))}
        </ListCard>
      )}
    </div>
  );
}
