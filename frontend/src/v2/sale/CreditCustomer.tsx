import { UserPlus } from "lucide-react";
import { useGateways } from "../../core/gateways/gateways";
import { useLookup } from "../../features/sales/useLookup";
import { formatMoney } from "../../shared/format";
import { AmountField, Badge, ListCard, ListCardRow, TextField } from "../../shared/ui";
import { SectionHeader } from "../ui/SectionHeader";
import { EMPTY_CUSTOMER, type CreditCustomer } from "./saleDraft";
import { addLabel } from "./saleText";

export const CREDIT_TITLE = "Client à crédit";
export const CUSTOMER_NAME = "Nom du client";
export const CUSTOMER_PHONE = "Téléphone (facultatif)";
export const DEPOSIT_LABEL = "Acompte versé aujourd'hui";
export const DEPOSIT_HINT = "0 si rien n'est versé";
export const EXISTING_PHONE_HINT =
  "Numéro de la fiche du client. Modifiez-le ici, pour cette vente seulement.";
export const SUGGESTIONS_LABEL = "Clients proposés";
export const CUSTOMERS_OFFLINE = "Connexion nécessaire pour proposer les clients existants.";

export interface CreditCustomerProps {
  shopId: string;
  value: CreditCustomer;
  deposit: number | null;
  total: number;
  errors: { name?: string | undefined; phone?: string | undefined; deposit?: string | undefined };
  onChange: (customer: CreditCustomer) => void;
  onDeposit: (deposit: number | null) => void;
}

/** Propositions pendant la frappe (nom + numéro), puis « Ajouter « nom tapé » » (étape 6). */
function Suggestions({
  shopId,
  name,
  onChange,
}: Pick<CreditCustomerProps, "shopId" | "onChange"> & { name: string }) {
  const { sales } = useGateways();
  const query = name.trim();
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
              onChange({
                name: customer.name,
                phone: customer.phone ?? "",
                existing: customer,
                chosen: true,
              });
            }}
          />
        ))}
        <ListCardRow
          title={addLabel(name)}
          badge={<Badge status="upcoming">Nouveau client</Badge>}
          onOpen={() => {
            onChange({ name: query, phone: "", existing: null, chosen: true });
          }}
        />
      </ListCard>
    </>
  );
}

/**
 * Crédit (étapes 6, 6 bis, 6 ter) : un seul champ « Nom du client » avec propositions, numéro
 * facultatif (modifiable pour cette vente), acompte (0 accepté) et « Reste à payer ».
 */
export function CreditCustomerFields(props: CreditCustomerProps) {
  const { shopId, value, deposit, total, errors, onChange, onDeposit } = props;
  const remaining = Math.max(0, total - (deposit ?? 0));
  const suggesting = !value.chosen && value.name.trim() !== "";
  return (
    <section aria-label={CREDIT_TITLE} className="flex flex-col gap-4">
      <SectionHeader title={CREDIT_TITLE} />
      <TextField
        label={CUSTOMER_NAME}
        autoComplete="off"
        value={value.name}
        error={errors.name}
        onChange={(event) => {
          // Retaper le nom défait le choix : les propositions reviennent.
          onChange({ ...EMPTY_CUSTOMER, name: event.target.value });
        }}
      />
      {suggesting && <Suggestions shopId={shopId} name={value.name} onChange={onChange} />}
      {value.chosen && (
        <>
          <p className="m-0 flex items-center gap-2">
            {value.existing === null ? (
              <Badge status="upcoming">Nouveau client</Badge>
            ) : (
              <Badge status="success">Client existant</Badge>
            )}
            {value.existing === null && (
              <span className="flex items-center gap-1 text-body text-text-muted">
                <UserPlus aria-hidden="true" className="size-6 shrink-0" />
                créé avec la vente
              </span>
            )}
          </p>
          <TextField
            label={CUSTOMER_PHONE}
            type="tel"
            inputMode="tel"
            autoComplete="off"
            hint={value.existing === null ? "9 chiffres, ex. 6 90 00 00 00" : EXISTING_PHONE_HINT}
            value={value.phone}
            error={errors.phone}
            onChange={(event) => {
              onChange({ ...value, phone: event.target.value });
            }}
          />
        </>
      )}
      <AmountField
        label={DEPOSIT_LABEL}
        hint={DEPOSIT_HINT}
        value={deposit}
        error={errors.deposit}
        onChange={onDeposit}
      />
      <p className="m-0 flex items-baseline justify-between gap-4 text-credit-text">
        <span className="text-lead">Reste à payer</span>
        <strong className="text-amount font-bold tabular-nums">{formatMoney(remaining)}</strong>
      </p>
    </section>
  );
}
