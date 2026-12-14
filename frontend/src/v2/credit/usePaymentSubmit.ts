import { useState } from "react";
import { ApiError, NetworkError } from "../../core/api/errors";
import { asError } from "../../features/sales/asError";
import type { SaleModes } from "../sale/saleCommand";
import { PAYMENT_LABELS } from "../sale/saleText";
import { useCreditDeps, type CustomerPayment } from "./creditDeps";
import {
  AMOUNT_REQUIRED,
  CUSTOMER_REQUIRED,
  overpaymentMessage,
  PAYMENT_FAILED,
  PAYMENT_OFFLINE,
} from "./creditText";
import type { CustomerPick, PickedCustomer } from "./customerPick";

export type PaymentMode = "cash" | "mobile_money";

export interface PaymentDraft {
  customer: CustomerPick;
  amount: number | null;
  mode: PaymentMode;
  reference: string;
  orderNote: string;
}

export const emptyPayment = (customer: CustomerPick): PaymentDraft => ({
  customer,
  amount: null,
  mode: "cash",
  reference: "",
  orderNote: "",
});

export interface PaymentProblems {
  customer?: string;
  amount?: string;
}

export function paymentProblems(draft: PaymentDraft): PaymentProblems {
  const problems: PaymentProblems = {};
  if (!draft.customer.chosen || draft.customer.existing === null) {
    problems.customer = CUSTOMER_REQUIRED;
  }
  if (draft.amount === null || draft.amount <= 0) problems.amount = AMOUNT_REQUIRED;
  return problems;
}

/** Ce qui a été envoyé, pour la confirmation (le serveur ne renvoie ni client ni mode). */
export interface PaymentSent {
  customer: PickedCustomer;
  modeLabel: string;
  paidOn: Date;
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
 * Envoi du versement réparti (`POST /customers/{id}/payments`, T11/T12). Montant au-delà du dû
 * → message avec le reste (422 `OVERPAYMENT`, rien n'est enregistré) ; coupure → « Connexion
 * nécessaire » ; autre refus → son message. La saisie n'est jamais effacée par un échec.
 */
export function usePaymentSubmit(
  shopId: string,
  modes: SaleModes,
  onRecorded: (result: CustomerPayment, sent: PaymentSent) => void,
) {
  const { payCustomer, now } = useCreditDeps();
  const [submitting, setSubmitting] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [fatal, setFatal] = useState<unknown>(null);
  if (fatal !== null) throw asError(fatal);

  const submit = async (draft: PaymentDraft) => {
    if (submitting) return;
    setShowErrors(true);
    const problems = paymentProblems(draft);
    const customer = draft.customer.existing;
    if (customer === null || draft.amount === null || Object.keys(problems).length > 0) {
      setMessage(problems.customer ?? problems.amount ?? null);
      return;
    }
    const mode = draft.mode === "mobile_money" ? modes.mobileMoney : modes.cash;
    if (mode === null) throw new Error("usePaymentSubmit : aucun mode Mobile Money");
    setMessage(null);
    setSubmitting(true);
    const paidOn = now();
    try {
      const result = await payCustomer(
        shopId,
        customer.id,
        {
          amount: draft.amount,
          mode_id: mode.id,
          reference: draft.mode === "mobile_money" ? orNull(draft.reference) : null,
          order_note: orNull(draft.orderNote),
        },
        paidOn,
      );
      onRecorded(result, { customer, modeLabel: PAYMENT_LABELS[draft.mode], paidOn });
    } catch (error) {
      try {
        if (error instanceof ApiError && error.code === "OVERPAYMENT") {
          setMessage(overpaymentMessage(remainingOf(error)));
        } else if (error instanceof NetworkError) setMessage(PAYMENT_OFFLINE);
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
