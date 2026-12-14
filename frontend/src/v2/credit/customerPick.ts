import type { CustomerKind } from "../../core/gateways/customersContract";
import type { CustomerSummary, Receivable } from "../../core/gateways/receivablesContract";
import { customerKind } from "../../features/sales/buildCommand";

/** Client existant retenu : ce qu'il faut pour le versement, la fiche et la dette. */
export interface PickedCustomer {
  id: string;
  name: string;
  /** `null` : client sans numéro (B11). */
  phone: string | null;
  kind: CustomerKind;
}

/**
 * Client choisi dans le champ « Client » : le nom tapé, le client existant retenu (ou `null`
 * pour un nouveau client, « Ajouter une dette » seulement) et si le choix est fait.
 */
export interface CustomerPick {
  name: string;
  existing: PickedCustomer | null;
  chosen: boolean;
}

export const EMPTY_PICK: CustomerPick = { name: "", existing: null, chosen: false };

export function pickedOf(customer: CustomerSummary): PickedCustomer {
  const { id, name, phone } = customer;
  return { id, name, phone, kind: customerKind(customer.kind) };
}

/** Client d'une créance (liste du gérant) : le serveur le retrouve par son `id`. */
export function pickedOfRef(ref: Receivable["customer"]): PickedCustomer {
  return { ...ref, kind: "individual" };
}

export const pickOf = (customer: PickedCustomer): CustomerPick => ({
  name: customer.name,
  existing: customer,
  chosen: true,
});
