/**
 * Passerelles des Créances v2 (parcours Créances, T11 à T13) : la passerelle réelle des
 * créances de la v1 (relevé, liste, recherche de clients, modes, dette ancienne) et le
 * versement **réparti** `POST /customers/{id}/payments` (B6). Rien n'est avalé : `ApiError`
 * et `NetworkError` remontent à l'écran.
 */
import { createContext, useContext } from "react";
import type { components } from "../../core/api/schema.gen";
import { capturedAtHeader } from "../../core/api/capturedAt";
import { createHttpReceivables } from "../../core/gateways/httpReceivables";
import type { ReceivablesGateway } from "../../core/gateways/receivablesContract";
import type { AppServices } from "../../core/services/createServices";

type Schemas = components["schemas"];

export type CustomerPaymentInput = Schemas["CustomerPaymentRequest"];
export type CustomerPayment = Schemas["CustomerPaymentResponse"];
export type PaymentAllocation = Schemas["CustomerPaymentAllocationResponse"];

const PAYMENTS = "/api/v1/shops/{shop_id}/customers/{customer_id}/payments";

/** `capturedAt` : heure de l'appareil, envoyée en `X-Captured-At` (saisie hors-ligne). */
export type PayCustomer = (
  shopId: string,
  customerId: string,
  body: CustomerPaymentInput,
  capturedAt: Date,
) => Promise<CustomerPayment>;

export function createPayCustomer({ api, session }: AppServices): PayCustomer {
  return (shopId, customerId, body, capturedAt) =>
    session.authorized((token) =>
      api.post(PAYMENTS, {
        token,
        params: { shop_id: shopId, customer_id: customerId },
        body,
        headers: { "X-Captured-At": capturedAtHeader(capturedAt) },
      }),
    );
}

export interface CreditDeps {
  gateway: ReceivablesGateway;
  payCustomer: PayCustomer;
  now: () => Date;
}

export function createCreditDeps(services: AppServices): CreditDeps {
  return {
    gateway: createHttpReceivables(services),
    payCustomer: createPayCustomer(services),
    now: () => new Date(),
  };
}

export const CreditContext = createContext<CreditDeps | null>(null);

/** Hors d'un fournisseur, c'est une erreur de câblage (fail-fast). */
export function useCreditDeps(): CreditDeps {
  const deps = useContext(CreditContext);
  if (deps === null) throw new Error("useCreditDeps doit être appelé sous CreditContext");
  return deps;
}
