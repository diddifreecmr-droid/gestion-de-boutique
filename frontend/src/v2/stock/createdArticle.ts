/**
 * « Article enregistré » (étape 6 bis) : le formulaire revient à la liste avec ce message dans
 * l'état de navigation (`navigate(path, { state })`), jamais dans l'adresse.
 */

export interface CreatedArticle {
  /** Nom servi par le serveur (« Tergal — Gris »). */
  name: string;
  /** Le tissu existait déjà : la couleur reprend ses prix et sa longueur de rouleau. */
  reusedFabric: boolean;
}

export const CREATED_KEY = "createdArticle";

export function createdState(created: CreatedArticle): Record<string, CreatedArticle> {
  return { [CREATED_KEY]: created };
}

/** Lit le message dans l'état de navigation ; un état mal formé est une erreur de câblage. */
export function createdArticleOf(state: unknown): CreatedArticle | null {
  if (typeof state !== "object" || state === null) return null;
  const value: unknown = Reflect.get(state, CREATED_KEY);
  if (value === undefined) return null;
  const name: unknown = typeof value === "object" && value !== null && Reflect.get(value, "name");
  const reused: unknown =
    typeof value === "object" && value !== null && Reflect.get(value, "reusedFabric");
  if (typeof name !== "string" || name === "" || typeof reused !== "boolean") {
    throw new Error("État de navigation « createdArticle » invalide");
  }
  return { name, reusedFabric: reused };
}
