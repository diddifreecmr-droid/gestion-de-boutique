import { UserPlus } from "lucide-react";
import { useGateways } from "../../core/gateways/gateways";
import { useLookup } from "../../features/sales/useLookup";
import { Badge, ListCard, ListCardRow, TextField } from "../../shared/ui";
import { type SaleCustomer } from "./saleDraft";
import { addLabel } from "./saleText";

export const CUSTOMER_TITLE = "Client";
export const CUSTOMER_NAME = "Nom du client";
export const CUSTOMER_NAME_OPTIONAL = "Nom du client (facultatif)";
export const SUGGESTIONS_LABEL = "Clients proposés";
export const CUSTOMERS_OFFLINE = "Connexion nécessaire pour proposer les clients existants.";

export interface SaleCustomerProps {
  shopId: string;
  value: SaleCustomer;
  /** Crédit : le nom devient obligatoire (étape 6) ; sinon il est facultatif (étape 5). */
  required: boolean;
  error?: string | undefined;
  onChange: (customer: SaleCustomer) => void;
}

/** Propositions pendant la frappe (nom + numéro), puis « Ajouter « nom tapé » » (étape 6). */
function Suggestions({ shopId, value, onChange }: Omit<SaleCustomerProps, "required" | "error">) {
  const { sales } = useGateways();
  const query = value.name.trim();
  const lookup = useLookup(query, () => sales.searchCustomers(shopId, query));
  const items = lookup.status === "ready" ? lookup.value.items : [];
  return (
    <>
      {lookup.status === "offline" && (
        <p className="m-0 text-body text-text-muted">{CUSTOMERS_OFFLINE}</p>
      )}
      <ListCard label={SUGGESTIONS_LABEL}>
        {items.map((customer) => (
          <ListCardRow
            key={customer.id}
            title={customer.name}
            subtitle={customer.phone ?? "Sans numéro"}
            onOpen={() => {
              // Étape 6 bis : le numéro de la fiche s'affiche (sinon on garde celui tapé).
              onChange({
                name: customer.name,
                phone: customer.phone ?? value.phone,
                existing: customer,
                chosen: true,
              });
            }}
          />
        ))}
        <ListCardRow
          title={addLabel(value.name)}
          badge={<Badge status="upcoming">Nouveau client</Badge>}
          onOpen={() => {
            onChange({ name: query, phone: value.phone, existing: null, chosen: true });
          }}
        />
      </ListCard>
    </>
  );
}

/**
 * Client de la vente (étapes 5, 6, 6 bis, 6 ter) : un seul champ « Nom du client », toujours
 * visible au-dessus du paiement, avec propositions pendant la frappe. Vide : vente sans client
 * (comptant, Mobile Money) ; obligatoire au crédit.
 */
export function SaleCustomerField(props: SaleCustomerProps) {
  const { shopId, value, required, error, onChange } = props;
  const suggesting = !value.chosen && value.name.trim() !== "";
  return (
    <section aria-label={CUSTOMER_TITLE} className="flex flex-col gap-4">
      <TextField
        label={required ? CUSTOMER_NAME : CUSTOMER_NAME_OPTIONAL}
        autoComplete="off"
        value={value.name}
        error={error}
        onChange={(event) => {
          // Retaper le nom défait le choix : les propositions reviennent. Le numéro tapé reste,
          // sauf celui d'une fiche choisie (il n'est plus le bon).
          onChange({
            name: event.target.value,
            phone: value.existing === null ? value.phone : "",
            existing: null,
            chosen: false,
          });
        }}
      />
      {suggesting && <Suggestions shopId={shopId} value={value} onChange={onChange} />}
      {value.chosen && (
        <p className="m-0 flex items-center gap-2">
          {value.existing === null ? (
            <>
              <Badge status="upcoming">Nouveau client</Badge>
              <span className="flex items-center gap-1 text-body text-text-muted">
                <UserPlus aria-hidden="true" className="size-6 shrink-0" />
                créé avec la vente
              </span>
            </>
          ) : (
            <Badge status="success">Client existant</Badge>
          )}
        </p>
      )}
    </section>
  );
}
