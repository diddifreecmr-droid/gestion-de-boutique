/**
 * « Arrivage enregistré » (étape 4 bis) : l'arrivage revient à la liste du stock avec ce message
 * dans l'état de navigation (`navigate(path, { state })`), jamais dans l'adresse.
 */
import type { RecordedArrival } from "./arrivalCommand";

export type { RecordedArrival };

export const RECORDED_KEY = "recordedArrival";

export function recordedState(recorded: RecordedArrival): Record<string, RecordedArrival> {
  return { [RECORDED_KEY]: recorded };
}

/** Lit le message dans l'état de navigation ; un état mal formé est une erreur de câblage. */
export function recordedArrivalOfState(state: unknown): RecordedArrival | null {
  if (typeof state !== "object" || state === null) return null;
  const value: unknown = Reflect.get(state, RECORDED_KEY);
  if (value === undefined) return null;
  if (typeof value !== "object" || value === null) {
    throw new Error("État de navigation « recordedArrival » invalide");
  }
  const number: unknown = Reflect.get(value, "number");
  const fabrics: unknown = Reflect.get(value, "fabrics");
  const meters: unknown = Reflect.get(value, "meters");
  // État laissé avant l'arrivage à la pièce : sans unité, c'étaient des mètres.
  const unit: unknown = Reflect.get(value, "unit") ?? "METER";
  if (
    (unit !== "METER" && unit !== "PIECE" && unit !== "UNIT") ||
    typeof number !== "string" ||
    typeof fabrics !== "number" ||
    !Number.isSafeInteger(fabrics) ||
    typeof meters !== "string"
  ) {
    throw new Error("État de navigation « recordedArrival » invalide");
  }
  return { number, fabrics, meters, unit };
}
