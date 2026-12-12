import { useIsOnline } from "../../core/services/servicesContext";
import { useLoad, type Load } from "../../features/stock/useLoad";

export type { Load };

export interface HomeLoad<T> {
  load: Load<T>;
  /** « Réessayer » : relit le serveur. */
  retry: () => void;
}

/**
 * Lecture d'un bloc de l'accueil v2 (RG-T25) : hors connexion, aucun chiffre n'est montré, même
 * déjà lu — l'état passe à « offline » et le retour du réseau relance la lecture. Un refus de
 * l'API donne « failed » (l'écran le dit) ; toute autre erreur est relancée (fail-fast).
 */
export function useHomeLoad<T>(key: string, load: () => Promise<T>): HomeLoad<T> {
  const online = useIsOnline();
  const { load: current, retry } = useLoad(`${key}|${String(online)}`, load);
  return { load: online ? current : { status: "offline" }, retry };
}
