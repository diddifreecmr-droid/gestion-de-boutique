import { useState } from "react";
import { ApiError, NetworkError } from "../../core/api/errors";
import { asError } from "../../features/sales/asError";
import type { Transfer } from "./transferDeps";
import { OFFLINE_SAVE } from "./transferText";

/**
 * Envoi d'une action sur un déplacement (réception, annulation) : la réponse remplace le
 * déplacement affiché ; un refus donne « <échec> : <message> », une coupure « Connexion
 * nécessaire » ; toute autre erreur remonte (fail-fast).
 */
export function useTransferAction(failed: string, onDone: (transfer: Transfer) => void) {
  const [running, setRunning] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [fatal, setFatal] = useState<unknown>(null);
  if (fatal !== null) throw asError(fatal);

  const run = async (action: () => Promise<Transfer>) => {
    if (running) return;
    setMessage(null);
    setRunning(true);
    try {
      onDone(await action());
    } catch (error) {
      if (error instanceof NetworkError) setMessage(OFFLINE_SAVE);
      else if (error instanceof ApiError) setMessage(`${failed} : ${error.message}`);
      else setFatal(error);
    } finally {
      setRunning(false);
    }
  };
  return { run, running, message, setMessage };
}
