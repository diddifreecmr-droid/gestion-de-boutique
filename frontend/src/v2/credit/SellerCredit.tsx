import { useState } from "react";
import { HomePending } from "../home/HomePending";
import type { CustomerPayment } from "./creditDeps";
import { MODES_FAILED, MODES_OFFLINE } from "./creditText";
import { PaymentDone } from "./PaymentDone";
import { PaymentForm } from "./PaymentForm";
import { useCreditModes } from "./useCreditModes";
import type { PaymentSent } from "./usePaymentSubmit";

/**
 * Créances v2 du vendeur (parcours Créances, V0 à V3) : l'onglet **est** le formulaire
 * « Enregistrer un versement » — ni liste de clients ni historique — puis la confirmation ;
 * « Nouveau versement » revient au formulaire vide.
 */
export function SellerCredit({ shopId }: { shopId: string }) {
  const modes = useCreditModes(shopId);
  const [done, setDone] = useState<{ result: CustomerPayment; sent: PaymentSent } | null>(null);
  const [round, setRound] = useState(0);
  if (modes.load.status !== "ready") {
    return (
      <HomePending
        load={modes.load}
        retry={modes.retry}
        label="Préparation du versement…"
        offlineMessage={MODES_OFFLINE}
        failedMessage={MODES_FAILED}
      />
    );
  }
  if (done !== null) {
    return (
      <PaymentDone
        result={done.result}
        sent={done.sent}
        onNew={() => {
          setDone(null);
          setRound((n) => n + 1);
        }}
      />
    );
  }
  return (
    <PaymentForm
      key={round}
      shopId={shopId}
      modes={modes.load.value}
      onRecorded={(result, sent) => {
        setDone({ result, sent });
      }}
    />
  );
}
