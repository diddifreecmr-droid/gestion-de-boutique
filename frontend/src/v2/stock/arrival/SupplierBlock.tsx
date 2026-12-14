import { useState, type ReactNode } from "react";
import { uuidV7 } from "../../../core/api/uuidv7";
import type { PurchasingGateway, Supplier } from "../../../core/gateways/purchasingContract";
import { purchaseErrorMessage } from "../../../features/purchasing/purchaseErrors";
import { folded } from "../../../features/purchasing/search";
import { asError } from "../../../features/sales/asError";
import { FormAlert } from "../../../features/auth/FormAlert";
import { formatDate } from "../../../shared/format";
import { ListCard, ListCardRow, TextField } from "../../../shared/ui";
import { SectionHeader } from "../../ui/SectionHeader";
import { addSupplierLabel } from "./arrivalText";

export const BLOCK_TITLE = "Bon de livraison";
export const SUPPLIER_LABEL = "Fournisseur";
export const INVOICE_LABEL = "N° du bon (facultatif)";
export const DATE_LABEL = "Date de l'arrivage";
export const SUGGESTIONS_LABEL = "Fournisseurs proposés";
export const EDIT_HINT = "toucher pour modifier";
/** Propositions affichées au plus pendant la frappe. */
const SHOWN = 6;

export interface SupplierBlockProps {
  shopId: string;
  gateway: PurchasingGateway;
  suppliers: readonly Supplier[];
  value: { id: string; name: string } | null;
  onChange: (supplier: { id: string; name: string } | null) => void;
  /** Fournisseur créé par « Ajouter « nom » » : ajouté aux propositions. */
  onCreated: (supplier: Supplier) => void;
  invoiceRef: string;
  onInvoiceRef: (value: string) => void;
  date: string;
  onDate: (value: string) => void;
  errors: { supplier?: string | undefined; date?: string | undefined };
  /** Replié en une ligne (Figma S3) dès qu'un tissu est ajouté ; un appui le rouvre. */
  collapsed: boolean;
  onExpand: () => void;
  /** Choix du lieu de réception (Motos), sous la date ; absent ailleurs. */
  reception?: ReactNode;
  /** Lieu choisi, rappelé dans l'en-tête replié (« Reçu à Garoua-Boulaï »). */
  receptionName?: string | undefined;
}

/**
 * En-tête de l'arrivage (étape 1 ; Figma S1) : fournisseur avec propositions pendant la frappe
 * et dernière ligne « Ajouter « nom » » (création sans quitter la saisie), n° du bon, date.
 */
export function SupplierBlock(props: SupplierBlockProps) {
  const { shopId, gateway, suppliers, value, onChange, onCreated, errors } = props;
  const [text, setText] = useState(value?.name ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [fatal, setFatal] = useState<unknown>(null);
  if (fatal !== null) throw asError(fatal);

  if (props.collapsed) {
    const subtitle = [
      props.invoiceRef.trim() === "" ? null : `Bon ${props.invoiceRef.trim()}`,
      formatDate(props.date),
      props.receptionName === undefined ? null : `Reçu à ${props.receptionName}`,
      EDIT_HINT,
    ]
      .filter((part) => part !== null)
      .join(" · ");
    return (
      <ListCard label={BLOCK_TITLE}>
        <ListCardRow
          title={value?.name ?? "Fournisseur à indiquer"}
          subtitle={subtitle}
          onOpen={props.onExpand}
        />
      </ListCard>
    );
  }

  const typed = folded(text.trim());
  const suggesting = value === null && typed !== "";
  const found = suggesting
    ? suppliers.filter((s) => s.active && folded(s.name).includes(typed)).slice(0, SHOWN)
    : [];
  const exact = found.some((s) => folded(s.name) === typed);

  const create = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const created = await gateway.createSupplier(shopId, { id: uuidV7(), name: text.trim() });
      onCreated(created);
      onChange({ id: created.id, name: created.name });
      setText(created.name);
    } catch (error) {
      try {
        setMessage(purchaseErrorMessage(error));
      } catch (unexpected) {
        setFatal(unexpected);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-label={BLOCK_TITLE} className="flex flex-col gap-4">
      <SectionHeader title={BLOCK_TITLE} />
      <TextField
        label={SUPPLIER_LABEL}
        autoComplete="off"
        value={text}
        error={errors.supplier}
        onChange={(event) => {
          // Retaper le nom défait le choix : les propositions reviennent.
          setText(event.target.value);
          setMessage(null);
          if (value !== null) onChange(null);
        }}
      />
      {suggesting && (
        <ListCard label={SUGGESTIONS_LABEL}>
          {found.map((supplier) => (
            <ListCardRow
              key={supplier.id}
              title={supplier.name}
              subtitle={supplier.phone ?? supplier.city ?? undefined}
              onOpen={() => {
                onChange({ id: supplier.id, name: supplier.name });
                setText(supplier.name);
              }}
            />
          ))}
          {!exact && (
            <ListCardRow
              title={busy ? "Envoi…" : addSupplierLabel(text)}
              onOpen={() => {
                if (!busy) void create();
              }}
            />
          )}
        </ListCard>
      )}
      <FormAlert message={message} />
      <TextField
        label={INVOICE_LABEL}
        autoComplete="off"
        value={props.invoiceRef}
        onChange={(event) => {
          props.onInvoiceRef(event.target.value);
        }}
      />
      <TextField
        label={DATE_LABEL}
        type="date"
        value={props.date}
        error={errors.date}
        onChange={(event) => {
          props.onDate(event.target.value);
        }}
      />
      {props.reception}
    </section>
  );
}
