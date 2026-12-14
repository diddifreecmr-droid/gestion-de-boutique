import { useState } from "react";
import { ApiError } from "../../core/api/errors";
import type { SaleLocation } from "../../core/gateways/catalogContract";
import { useGateways } from "../../core/gateways/gateways";
import type { SaleResult } from "../../core/gateways/salesContract";
import { asError } from "../../features/sales/asError";
import { saleErrorMessage } from "../../features/sales/saleErrorMessage";
import { useV2Profile } from "../profile/v2ProfileContext";
import { buildV2Command, type SaleModes } from "./saleCommand";
import { blocking, FIX_FIELDS, saleIssues } from "./saleChecks";
import { lineComplete, type V2SaleDraft } from "./saleDraft";

export { OFFLINE_MESSAGE } from "../../features/sales/saleErrorMessage";

export const BELOW_MINIMUM =
  "Prix inférieur au minimum de la boutique : demandez au gérant ou changez le prix.";

interface Options {
  shopId: string;
  location: SaleLocation;
  modes: SaleModes;
  draft: V2SaleDraft;
  /** Pose le brouillon envoyé (carte complète validée d'office, étape « Valider la vente »). */
  setDraft: (draft: V2SaleDraft) => void;
  onRecorded: (sale: SaleResult) => void;
}

/**
 * Envoi de la vente par la passerelle des ventes (même file hors connexion que la v1). Une carte
 * ouverte complète est validée d'office ; incomplète, rien ne part et le message le dit. Le
 * brouillon n'est jamais effacé par un échec ; une erreur hors contrat est relancée (fail-fast).
 */
export function useV2Submit({ shopId, location, modes, draft, setDraft, onRecorded }: Options) {
  const { sales } = useGateways();
  const { freePrice } = useV2Profile();
  const [submitting, setSubmitting] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [fatal, setFatal] = useState<unknown>(null);
  if (fatal !== null) throw asError(fatal);

  const submit = async () => {
    if (submitting) return;
    setShowErrors(true);
    const open = draft.lines.find((line) => line.key === draft.openKey);
    const sent = open !== undefined && lineComplete(open) ? { ...draft, openKey: null } : draft;
    const issues = saleIssues(sent);
    if (blocking(issues)) {
      setMessage(issues.summary ?? FIX_FIELDS);
      return;
    }
    setDraft(sent);
    setMessage(null);
    setSubmitting(true);
    try {
      const command = buildV2Command(sent, location.id, modes, new Date(), freePrice);
      onRecorded(await sales.recordSale(shopId, command, new Date()));
    } catch (error) {
      if (error instanceof ApiError && error.code === "PRICE_BELOW_MINIMUM")
        setMessage(BELOW_MINIMUM);
      else {
        try {
          setMessage(saleErrorMessage(error, sent.lines, location.name));
        } catch (unexpected) {
          setFatal(unexpected);
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return { submit, submitting, showErrors, message };
}
