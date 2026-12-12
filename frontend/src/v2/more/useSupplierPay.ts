import { useState } from "react";
import { ApiError, NetworkError } from "../../core/api/errors";
import { asError } from "../../features/sales/asError";
import { OFFLINE_MESSAGE } from "../../features/sales/saleErrorMessage";
import type { SaleModes } from "../sale/saleCommand";
import { PAYMENT_LABELS } from "../sale/saleText";
import { useMoreDeps, type SupplierAccount, type SupplierPaymentResult } from "./moreDeps";
import { EMPTY_PICK, pickOf, type SupplierPick } from "./supplierPick";
import {
  AMOUNT_REQUIRED,
  overpaymentMessage,
  PAYMENT_FAILED,
  SUPPLIER_REQUIRED,
} from "./supplierText";

export type PaymentMode = "cash" | "mobile_money";

export interface PaymentDraft {
  supplier: SupplierPick;
  amount: number | null;
  mode: PaymentMode;
  reference: string;
  note: string;
}

export const emptyPayment = (supplier: SupplierAccount | null): PaymentDraft => ({
  supplier: supplier === null ? EMPTY_PICK : pickOf(supplier),
  amount: null,
  mode: "cash",
  reference: "",
  note: "",
});

export interface PaymentProblems {
  supplier?: string;
  amount?: string;
}

export function paymentProblems(draft: PaymentDraft): PaymentProblems {
  const problems: PaymentProblems = {};
  if (draft.supplier.chosen === null) problems.supplier = SUPPLIER_REQUIRED;
  if (draft.amount === null || draft.amount <= 0) problems.amount = AMOUNT_REQUIRED;
  return problems;
}

/** Ce qui a été envoyé, pour le message de retour (le serveur ne renvoie ni nom ni mode). */
export interface PaymentSent {
  supplier: SupplierAccount;
  modeLabel: string;
}

const orNull = (text: string) => (text.trim() === "" ? null : text.trim());

function remainingOf(error: ApiError): number {
  const remaining = error.details["remaining"];
  if (typeof remaining !== "number") {
    throw new Error(
      `OVERPAYMENT sans « details.remaining » lisible : ${JSON.stringify(error.details)}`,
    );
  }
  return remaining;
}

/**
 * Envoi du paiement fournisseur réparti (`POST /suppliers/{id}/payments`, T18). Montant au-delà
 * du dû → message avec le reste (422 `OVERPAYMENT`, rien n'est enregistré) ; coupure →
 * « Connexion nécessaire » ; autre refus → son message. La saisie n'est jamais effacée.
 */
export function useSupplierPay(
  shopId: string,
  modes: SaleModes,
  onRecorded: (result: SupplierPaymentResult, sent: PaymentSent) => void,
) {
  const { paySupplier } = useMoreDeps();
  const [submitting, setSubmitting] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [fatal, setFatal] = useState<unknown>(null);
  if (fatal !== null) throw asError(fatal);

  const submit = async (draft: PaymentDraft) => {
    if (submitting) return;
    setShowErrors(true);
    const problems = paymentProblems(draft);
    const supplier = draft.supplier.chosen;
    if (supplier === null || draft.amount === null || Object.keys(problems).length > 0) {
      setMessage(problems.supplier ?? problems.amount ?? null);
      return;
    }
    const mode = draft.mode === "mobile_money" ? modes.mobileMoney : modes.cash;
    if (mode === null) throw new Error("useSupplierPay : aucun mode Mobile Money");
    setMessage(null);
    setSubmitting(true);
    try {
      const result = await paySupplier(shopId, supplier.id, {
        amount: draft.amount,
        mode_id: mode.id,
        reference: draft.mode === "mobile_money" ? orNull(draft.reference) : null,
        note: orNull(draft.note),
      });
      onRecorded(result, { supplier, modeLabel: PAYMENT_LABELS[draft.mode] });
    } catch (error) {
      try {
        if (error instanceof ApiError && error.code === "OVERPAYMENT") {
          setMessage(overpaymentMessage(remainingOf(error)));
        } else if (error instanceof NetworkError) setMessage(OFFLINE_MESSAGE);
        else if (error instanceof ApiError) setMessage(`${PAYMENT_FAILED} : ${error.message}`);
        else throw asError(error);
      } catch (unexpected) {
        setFatal(unexpected);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return { submit, submitting, showErrors, message };
}
