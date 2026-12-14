import { useLookup } from "../../features/sales/useLookup";
import { Badge, ListCard, ListCardRow, TextField } from "../../shared/ui";
import { addLabel } from "../sale/saleText";
import { useCreditDeps } from "./creditDeps";
import {
  CUSTOMER_LABEL,
  CUSTOMER_PLACEHOLDER,
  CUSTOMERS_OFFLINE,
  NO_CUSTOMER_FOUND,
  SUGGESTIONS_LABEL,
} from "./creditText";
import { EMPTY_PICK, pickedOf, pickOf, type CustomerPick } from "./customerPick";

export interface CustomerPickerProps {
  shopId: string;
  value: CustomerPick;
  onChange: (pick: CustomerPick) => void;
  /** « Ajouter « nom » » en fin de liste (dette d'un nouveau client, G2). */
  allowNew?: boolean;
  error?: string | undefined;
}

function Suggestions({ shopId, name, onChange, allowNew }: CustomerPickerProps & { name: string }) {
  const { gateway } = useCreditDeps();
  const query = name.trim();
  const lookup = useLookup(query, () => gateway.searchCustomers(shopId, query));
  const items = lookup.status === "ready" ? lookup.value : [];
  const nothing = lookup.status === "ready" && items.length === 0 && allowNew !== true;
  return (
    <>
      {lookup.status === "offline" && (
        <p className="m-0 text-body text-text-muted">{CUSTOMERS_OFFLINE}</p>
      )}
      {nothing && <p className="m-0 text-body text-text-muted">{NO_CUSTOMER_FOUND}</p>}
      {(items.length > 0 || allowNew === true) && (
        <ListCard label={SUGGESTIONS_LABEL}>
          {items.map((customer) => (
            <ListCardRow
              key={customer.id}
              title={customer.name}
              subtitle={customer.phone}
              onOpen={() => {
                onChange(pickOf(pickedOf(customer)));
              }}
            />
          ))}
          {allowNew === true && (
            <ListCardRow
              title={addLabel(name)}
              badge={<Badge status="upcoming">Nouveau client</Badge>}
              onOpen={() => {
                onChange({ name: query, existing: null, chosen: true });
              }}
            />
          )}
        </ListCard>
      )}
    </>
  );
}

/**
 * Champ « Client » (V1, G2) : un seul champ avec propositions pendant la frappe ; retaper le
 * nom défait le choix. Aucune liste de clients à parcourir : on tape, on choisit.
 */
export function CustomerPicker(props: CustomerPickerProps) {
  const { value, onChange, error } = props;
  const suggesting = !value.chosen && value.name.trim() !== "";
  return (
    <>
      <TextField
        label={CUSTOMER_LABEL}
        placeholder={CUSTOMER_PLACEHOLDER}
        autoComplete="off"
        value={value.name}
        error={error}
        onChange={(event) => {
          onChange({ ...EMPTY_PICK, name: event.target.value });
        }}
      />
      {suggesting && <Suggestions {...props} name={value.name} />}
      {value.chosen && (
        <p className="m-0">
          {value.existing === null ? (
            <Badge status="upcoming">Nouveau client</Badge>
          ) : (
            <Badge status="success">Client existant</Badge>
          )}
        </p>
      )}
    </>
  );
}
