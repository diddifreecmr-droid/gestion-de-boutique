/** Fournisseur choisi dans le champ « Fournisseur » (P3) et ses propositions : calculs purs. */
import type { SupplierAccount } from "./moreDeps";

/** Fournisseur choisi dans le champ : le nom tapé et le fournisseur retenu (ou non encore). */
export interface SupplierPick {
  name: string;
  chosen: SupplierAccount | null;
}

export const EMPTY_PICK: SupplierPick = { name: "", chosen: null };
export const pickOf = (supplier: SupplierAccount): SupplierPick => ({
  name: supplier.name,
  chosen: supplier,
});

const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("fr-FR")
    .trim();

/** Fournisseurs dont le nom contient la saisie (accents et casse ignorés), actifs seulement. */
export function suggestionsFor(
  suppliers: readonly SupplierAccount[],
  query: string,
): SupplierAccount[] {
  const needle = fold(query);
  if (needle === "") return [];
  return suppliers.filter((s) => s.active && fold(s.name).includes(needle));
}
