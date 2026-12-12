import { useState, type ReactNode } from "react";
import { LogOut } from "lucide-react";
import { useServices, useSession } from "../../core/services/servicesContext";
import { DiscardQueueDialogs } from "../../features/settings/DiscardQueueDialogs";
import { ConfirmDialog, useToast } from "../../shared/ui";
import { QUEUE_FAILED, SIGN_OUT, SIGN_OUT_BODY, SIGN_OUT_FAILED, SIGN_OUT_TITLE } from "./moreText";

export interface SignOut {
  /** « Se déconnecter » touché : vérification des saisies en attente, puis confirmation. */
  start: () => void;
  /** Les boîtes de dialogue, à rendre dans l'écran. */
  dialogs: ReactNode;
}

/**
 * Déconnexion (P0 bis, P10) par le service de session existant : confirmation simple ; des
 * saisies hors connexion en attente demandent la double confirmation de la v1 (RG-T24), via
 * les mêmes boîtes de dialogue.
 */
export function useSignOut(): SignOut {
  const session = useSession();
  const { offline } = useServices();
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const [waiting, setWaiting] = useState(0);
  const fail = (what: string) => (error: unknown) => {
    toast.show({
      tone: "error",
      message: `${what} : ${error instanceof Error ? error.message : String(error)}`,
    });
  };
  const start = () => {
    // V1 (aucun droit hors connexion) : confirmation simple, sans rien lire.
    if (offline.rights.enabledShops().length === 0) {
      setConfirming(true);
      return;
    }
    offline.waiting().then((count) => {
      if (count === 0) setConfirming(true);
      else setWaiting(count);
    }, fail(QUEUE_FAILED));
  };
  const dialogs = (
    <>
      <ConfirmDialog
        open={confirming}
        title={SIGN_OUT_TITLE}
        confirmLabel={SIGN_OUT}
        confirmIcon={LogOut}
        onCancel={() => {
          setConfirming(false);
        }}
        onConfirm={() => {
          setConfirming(false);
          session.logout().catch(fail(SIGN_OUT_FAILED));
        }}
      >
        {SIGN_OUT_BODY}
      </ConfirmDialog>
      <DiscardQueueDialogs
        count={waiting}
        onCancel={() => {
          setWaiting(0);
        }}
        onDiscard={() => {
          setWaiting(0);
          offline
            .discard()
            .then(() => session.logout())
            .catch(fail(SIGN_OUT_FAILED));
        }}
      />
    </>
  );
  return { start, dialogs };
}
