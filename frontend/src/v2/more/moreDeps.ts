/**
 * Passerelles de l'onglet Plus v2 (docs/parcours/plus.md, T18 à T20) : les passerelles réelles
 * de la v1 (achats et fournisseurs, dépenses, réglages et membres) et les deux appels que la
 * v1 ne connaît pas encore : la liste des fournisseurs **avec leur reste dû** et le paiement
 * fournisseur réparti `POST /suppliers/{id}/payments` (B5). Rien n'est avalé : `ApiError` et
 * `NetworkError` remontent à l'écran.
 */
import { createContext, useContext } from "react";
import type { components } from "../../core/api/schema.gen";
import type { ExpensesGateway } from "../../core/gateways/expensesContract";
import { createHttpExpenses } from "../../core/gateways/httpExpenses";
import { createHttpPurchasing } from "../../core/gateways/httpPurchasing";
import { createHttpShopAdmin } from "../../core/gateways/httpShopAdmin";
import type { PurchasingGateway } from "../../core/gateways/purchasingContract";
import type { ShopAdminGateway } from "../../core/gateways/shopAdminContract";
import type { AppServices } from "../../core/services/createServices";

type Schemas = components["schemas"];

/** Fournisseur de la liste, avec son reste dû (`GET /suppliers`, T18). */
export type SupplierAccount = Schemas["SupplierAccountResponse"];
export type SupplierPaymentInput = Schemas["SupplierPaymentRequest"];
export type SupplierPaymentResult = Schemas["SupplierPaymentResultResponse"];

const SUPPLIERS = "/api/v1/shops/{shop_id}/suppliers";
const PAYMENTS = "/api/v1/shops/{shop_id}/suppliers/{supplier_id}/payments";

export type ListSuppliers = (shopId: string) => Promise<SupplierAccount[]>;
export type PaySupplier = (
  shopId: string,
  supplierId: string,
  body: SupplierPaymentInput,
) => Promise<SupplierPaymentResult>;

/** La passerelle v1 (`suppliers`) cache le `balance` du contrat : lecture typée complète. */
export function createListSuppliers({ api, session }: AppServices): ListSuppliers {
  return async (shopId) => {
    const found = await session.authorized((token) =>
      api.get(SUPPLIERS, { token, params: { shop_id: shopId } }),
    );
    return found.items;
  };
}

export function createPaySupplier({ api, session }: AppServices): PaySupplier {
  return (shopId, supplierId, body) =>
    session.authorized((token) =>
      api.post(PAYMENTS, { token, params: { shop_id: shopId, supplier_id: supplierId }, body }),
    );
}

export interface MoreDeps {
  purchasing: PurchasingGateway;
  expenses: ExpensesGateway;
  admin: ShopAdminGateway;
  listSuppliers: ListSuppliers;
  paySupplier: PaySupplier;
  now: () => Date;
}

export function createMoreDeps(services: AppServices): MoreDeps {
  return {
    purchasing: createHttpPurchasing(services),
    expenses: createHttpExpenses(services),
    admin: createHttpShopAdmin(services),
    listSuppliers: createListSuppliers(services),
    paySupplier: createPaySupplier(services),
    now: () => new Date(),
  };
}

export const MoreContext = createContext<MoreDeps | null>(null);

/** Hors d'un fournisseur, c'est une erreur de câblage (fail-fast). */
export function useMoreDeps(): MoreDeps {
  const deps = useContext(MoreContext);
  if (deps === null) throw new Error("useMoreDeps doit être appelé sous MoreContext");
  return deps;
}
