import { useState } from "react";
import type { Purchase, PurchasingGateway } from "../../../core/gateways/purchasingContract";
import { priceGapsOf, type PriceGap } from "../../../features/purchasing/priceGap";
import { purchaseErrorMessage } from "../../../features/purchasing/purchaseErrors";
import { asError } from "../../../features/sales/asError";
import { arrivalIssues, blocking } from "./arrivalChecks";
import { buildArrivalBody } from "./arrivalCommand";
import { arrivalLineComplete, type ArrivalDraft } from "./arrivalDraft";
import { useArrivalVocab } from "./arrivalVocab";
import { useV2Profile } from "../../profile/v2ProfileContext";

interface Options {
  shopId: string;
  gateway: PurchasingGateway;
  /** Mode « Espèces » de la boutique : le paiement du fournisseur et l'acompte y sont posés. */
  cashModeId: string;
  today: string;
  draft: ArrivalDraft;
  /** Pose le brouillon envoyé (carte complète validée d'office). */
  setDraft: (draft: ArrivalDraft) => void;
  onRecorded: (purchase: Purchase) => void;
}

/**
 * Envoi de l'arrivage (`POST /purchases`, en ligne seulement : la v1 ne met aucun achat en
 * file). Une carte ouverte complète est validée d'office ; incomplète, rien ne part et le
 * message le dit. L'écart de prix (`422 PRICE_GAP_CONFIRMATION_REQUIRED`) ouvre une confirmation
 * (`gaps`) puis renvoie la même saisie confirmée. Le brouillon n'est jamais effacé par un échec ;
 * une erreur hors contrat est relancée (fail-fast).
 */
export function useArrivalSubmit(options: Options) {
  const { shopId, gateway, cashModeId, today, draft, setDraft, onRecorded } = options;
  const vocab = useArrivalVocab();
  const { counted } = useV2Profile();
  const [submitting, setSubmitting] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [gaps, setGaps] = useState<PriceGap[] | null>(null);
  const [fatal, setFatal] = useState<unknown>(null);
  if (fatal !== null) throw asError(fatal);

  const send = async (sent: ArrivalDraft, confirmPriceGap: boolean) => {
    setMessage(null);
    setGaps(null);
    setSubmitting(true);
    try {
      const body = buildArrivalBody(sent, cashModeId, today, confirmPriceGap, counted.unit);
      onRecorded(await gateway.record(shopId, body));
    } catch (error) {
      try {
        const found = priceGapsOf(error);
        if (found === null) setMessage(purchaseErrorMessage(error));
        else setGaps(found);
      } catch (unexpected) {
        setFatal(unexpected);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const submit = async () => {
    if (submitting) return;
    setShowErrors(true);
    const open = draft.lines.find((line) => line.key === draft.openKey);
    const sent =
      open !== undefined && arrivalLineComplete(open) ? { ...draft, openKey: null } : draft;
    const issues = arrivalIssues(sent, today, vocab);
    if (blocking(issues)) {
      setMessage(issues.summary ?? null);
      return;
    }
    setDraft(sent);
    await send(sent, false);
  };

  return {
    submit,
    submitting,
    showErrors,
    message,
    gaps,
    /** L'utilisateur confirme l'écart de prix : même saisie, `confirm_price_gap: true`. */
    confirmGaps: () => send(draft, true),
    dismissGaps: () => {
      setGaps(null);
    },
  };
}
