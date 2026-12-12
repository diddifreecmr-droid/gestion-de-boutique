/**
 * « Inventaire enregistré » (étape 5 ter) : l'inventaire revient à la liste du stock avec ce
 * message dans l'état de navigation (`navigate(path, { state })`), jamais dans l'adresse.
 */

export interface RecordedInventory {
  /** Articles dont la quantité a changé (lignes `changed` de l'aperçu du serveur). */
  corrected: number;
  /** Leurs noms, dans l'ordre de l'aperçu (« Djampar — Rouge »). */
  names: readonly string[];
}

export const RECORDED_INVENTORY_KEY = "recordedInventory";

export function recordedInventoryState(
  recorded: RecordedInventory,
): Record<string, RecordedInventory> {
  return { [RECORDED_INVENTORY_KEY]: recorded };
}

/** Lit le message dans l'état de navigation ; un état mal formé est une erreur de câblage. */
export function recordedInventoryOf(state: unknown): RecordedInventory | null {
  if (typeof state !== "object" || state === null) return null;
  const value: unknown = Reflect.get(state, RECORDED_INVENTORY_KEY);
  if (value === undefined) return null;
  if (typeof value !== "object" || value === null) {
    throw new Error("État de navigation « recordedInventory » invalide");
  }
  const corrected: unknown = Reflect.get(value, "corrected");
  const names: unknown = Reflect.get(value, "names");
  if (
    typeof corrected !== "number" ||
    !Number.isSafeInteger(corrected) ||
    corrected < 0 ||
    !Array.isArray(names) ||
    !names.every((name): name is string => typeof name === "string")
  ) {
    throw new Error("État de navigation « recordedInventory » invalide");
  }
  return { corrected, names };
}
