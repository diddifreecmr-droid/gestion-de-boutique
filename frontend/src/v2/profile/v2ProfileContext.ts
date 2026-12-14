/**
 * Profil v2 de la boutique ouverte, fourni par la coquille (`V2Shell`) à tous ses écrans. Un
 * écran v2 rendu hors de la coquille est une erreur de câblage : erreur explicite, jamais un
 * profil deviné. Les tests d'un écran isolé l'entourent de `V2ProfileContext.Provider`.
 */
import { createContext, useContext } from "react";
import type { V2Profile } from "./v2Profile";

export const V2ProfileContext = createContext<V2Profile | null>(null);

export function useV2Profile(): V2Profile {
  const profile = useContext(V2ProfileContext);
  if (profile === null) throw new Error("useV2Profile : écran v2 rendu hors de sa coquille");
  return profile;
}
