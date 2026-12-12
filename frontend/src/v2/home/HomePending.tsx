import { RotateCw, TriangleAlert, WifiOff } from "lucide-react";
import { Button, EmptyState, Skeleton } from "../../shared/ui";
import type { Load } from "./useHomeLoad";

/** Un bloc pas encore prêt : en lecture, hors connexion ou refusé par le serveur. */
export type Pending = Exclude<Load<unknown>, { status: "ready" }>;

export interface HomePendingProps {
  load: Pending;
  retry: () => void;
  /** Texte lu pendant la lecture (« Lecture des ventes du jour… »). */
  label: string;
  offlineMessage: string;
  /** Début de la phrase d'erreur ; le message du serveur suit (« : … »). */
  failedMessage: string;
}

/**
 * États d'attente de l'accueil v2 : squelette sans animation pendant la lecture, phrase claire
 * et « Réessayer » hors connexion ou en cas de refus (jamais de bloc vide ni silencieux).
 */
export function HomePending({
  load,
  retry,
  label,
  offlineMessage,
  failedMessage,
}: HomePendingProps) {
  if (load.status === "loading") return <Skeleton lines={3} label={label} />;
  const again = (
    <Button variant="secondary" icon={RotateCw} onClick={retry}>
      Réessayer
    </Button>
  );
  if (load.status === "offline") {
    return <EmptyState icon={WifiOff} message={offlineMessage} action={again} />;
  }
  return (
    <div role="alert">
      <EmptyState
        icon={TriangleAlert}
        message={`${failedMessage} : ${load.error.message}`}
        action={again}
      />
    </div>
  );
}
