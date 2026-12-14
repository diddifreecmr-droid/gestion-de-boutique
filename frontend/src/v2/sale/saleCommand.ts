/**
 * Brouillon v2 → corps de `POST /shops/{id}/sales`. Mêmes règles que la v1 (`buildCommand`) :
 * jour métier, client (`customerKind`, `normalizePhone`), quantité au dixième ; en plus, le
 * **total de ligne** tapé part en `line_total` (T3), le client est facultatif hors crédit et
 * les trois choix de paiement se résolvent sur les modes de la boutique par **famille** (T2).
 * Une moto (Motos v2) part avec sa couleur et son châssis, au prix total, en prix libre.
 */
import type { PaymentMode } from "../../core/gateways/catalogContract";
import type {
  RecordSaleCommand,
  SaleCustomerInput,
  SaleLineInput,
  SalePaymentInput,
} from "../../core/gateways/salesContract";
import { businessDay, customerKind } from "../../features/sales/buildCommand";
import { isCash } from "../../features/sales/paymentChoices";
import { normalizePhone } from "../../features/sales/phone";
import {
  asksPhone,
  quantityOf,
  saleTotal,
  type PaymentChoice,
  type V2Line,
  type V2SaleDraft,
} from "./saleDraft";
import { vehicleDetails } from "./vehicleLine";

export const MOBILE_MONEY = "mobile money";

/** Modes réels derrière Espèces et Mobile Money ; Mobile Money peut manquer (chip absente). */
export interface SaleModes {
  cash: PaymentMode;
  mobileMoney: PaymentMode | null;
}

const fold = (text: string) => text.trim().toLocaleLowerCase("fr");

/**
 * Espèces : famille `cash` (nommé « Espèces » de préférence) ; Mobile Money : famille
 * `mobile_money`, le mode nommé « Mobile Money » sinon le premier. Sans mode espèces, la vente
 * est impossible (acompte, comptant) : erreur explicite.
 */
export function resolveModes(modes: readonly PaymentMode[]): SaleModes {
  const cashModes = modes.filter((mode) => mode.family === "cash");
  const cash = cashModes.find(isCash) ?? cashModes[0];
  if (cash === undefined) throw new Error("La boutique n'a aucun mode de paiement en espèces");
  const mobile = modes.filter((mode) => mode.family === "mobile_money");
  const mobileMoney = mobile.find((mode) => fold(mode.name) === MOBILE_MONEY) ?? mobile[0] ?? null;
  return { cash, mobileMoney };
}

function orNull(text: string): string | null {
  const trimmed = text.trim();
  return trimmed === "" ? null : trimmed;
}

function lineInput(line: V2Line): SaleLineInput {
  const quantity = quantityOf(line);
  if (quantity === null) throw new Error("saleCommand : longueur illisible (contrôle sauté ?)");
  if (line.vehicle) return vehicleInput(line);
  const note = orNull(line.note);
  const base = {
    article_id: line.article.id,
    sale_mode: line.mode,
    quantity,
    details: [],
    ...(note === null ? {} : { note }),
  };
  if (line.priceKind === "total") {
    if (line.total === null) throw new Error("saleCommand : total vide (contrôle sauté ?)");
    return { ...base, line_total: line.total };
  }
  if (line.unitPrice === null) throw new Error("saleCommand : prix vide (contrôle sauté ?)");
  return { ...base, unit_price: line.unitPrice };
}

/** Une moto : quantité 1, couleur et châssis éventuel, prix total tapé (`line_total`). */
function vehicleInput(line: V2Line): SaleLineInput {
  if (line.total === null) throw new Error("saleCommand : prix total vide (contrôle sauté ?)");
  return {
    article_id: line.article.id,
    sale_mode: "unit",
    quantity: "1",
    details: vehicleDetails(line),
    line_total: line.total,
  };
}

/** Téléphone facultatif (étape 6 ter) : vide → absent ; tapé → forme E.164 ou erreur. */
export function customerPhone(raw: string): string | null {
  if (raw.trim() === "") return null;
  const phone = normalizePhone(raw);
  if (phone === null) throw new Error("saleCommand : téléphone invalide (contrôle sauté ?)");
  return phone;
}

/**
 * Client de la vente (étape 5) : nom vide → sans client (comptant, Mobile Money ; le crédit est
 * bloqué avant par les contrôles). Le numéro ne part que s'il est saisi à l'écran (Mobile Money,
 * crédit).
 */
function customerInput(draft: V2SaleDraft): SaleCustomerInput | null {
  const { name, phone: typed, existing } = draft.customer;
  const phone = asksPhone(draft.payment) ? customerPhone(typed) : null;
  if (existing !== null) {
    return { id: existing.id, name: existing.name, phone, kind: customerKind(existing.kind) };
  }
  const trimmed = name.trim();
  if (trimmed === "") {
    if (draft.payment === "credit")
      throw new Error("saleCommand : crédit sans client (contrôle sauté ?)");
    return null;
  }
  return { id: null, name: trimmed, phone, kind: "individual" };
}

function paymentMode(choice: PaymentChoice, modes: SaleModes): PaymentMode {
  if (choice === "mobile_money") {
    if (modes.mobileMoney === null) throw new Error("saleCommand : aucun mode Mobile Money");
    return modes.mobileMoney;
  }
  return modes.cash;
}

/** Comptant : tout sur le mode choisi ; crédit : l'acompte en espèces, ou rien. */
function payments(draft: V2SaleDraft, modes: SaleModes, total: number): SalePaymentInput[] {
  if (draft.payment === "credit") {
    const deposit = draft.deposit ?? 0;
    return deposit === 0 ? [] : [{ mode_id: modes.cash.id, amount: deposit, reference: null }];
  }
  // Mobile Money : le numéro du client est aussi celui du paiement (un seul champ, étape 5).
  const reference = draft.payment === "mobile_money" ? orNull(draft.customer.phone) : null;
  return [{ mode_id: paymentMode(draft.payment, modes).id, amount: total, reference }];
}

/**
 * `freePrice` (Motos v2) : `free_price: true`, ni prix minimum ni demande de prix ; absent
 * ailleurs, le corps reste celui de Textile et Prêt-à-porter.
 */
export function buildV2Command(
  draft: V2SaleDraft,
  locationId: string,
  modes: SaleModes,
  now: Date = new Date(),
  freePrice = false,
): RecordSaleCommand {
  const credit = draft.payment === "credit";
  return {
    ...(freePrice ? { free_price: true } : {}),
    id: draft.saleId,
    location_id: locationId,
    sold_on: businessDay(now),
    kind: credit ? "credit" : "cash",
    customer: customerInput(draft),
    lines: draft.lines.map(lineInput),
    payments: payments(draft, modes, saleTotal(draft.lines)),
    credit: credit ? { reminder_on: null, terms: null, guarantor: null } : null,
    price_request_id: null,
    note: null,
  };
}
