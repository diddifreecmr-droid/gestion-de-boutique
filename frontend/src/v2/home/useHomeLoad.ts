import { useEffect, useRef } from "react";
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
 *
 * Seul le **retour** du réseau relance la lecture, jamais la coupure : sinon une seule route
 * injoignable (réseau instable, une requête qui expire pendant qu'une autre passe) ferait
 * basculer l'état en boucle — chaque bascule relisant tous les blocs — et l'écran relirait le
 * serveur sans fin.
 */
export function useHomeLoad<T>(key: string, load: () => Promise<T>): HomeLoad<T> {
  const online = useIsOnline();
  const { load: current, retry } = useLoad(key, load);
  const wasOnline = useRef(online);
  useEffect(() => {
    // Au retour du réseau, seuls les blocs restés sans réponse relisent : un bloc déjà lu ne
    // relance pas de requête (sa réussite ferait rebasculer l'état en ligne, et ainsi de suite).
    if (online && !wasOnline.current && current.status === "offline") retry();
    wasOnline.current = online;
  }, [online, current.status, retry]);
  return { load: online ? current : { status: "offline" }, retry };
}
