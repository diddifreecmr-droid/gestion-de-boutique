/**
 * Brouillon d'arrivage → corps de `POST /shops/{id}/purchases` (T8) : le prix du lot part en
 * `line_total` (jamais `unit_price`), les coûts en un frais « other », le paiement du
 * fournisseur en `payments[]` (payé en entier : le total ; à crédit : l'acompte, ou rien). Un
 * champ manquant ici est un contrôle oublié (fail-fast), jamais une valeur inventée.
 */
import type {
  FeeRequest,
  LineRequest,
  Purchase,
  PurchaseCreate,
} from "../../../core/gateways/purchasingContract";
import { parseEntryQuantity } from "../../../features/purchasing/units";
import { arrivalCosting } from "./arrivalCosting";
import type { ArrivalDraft, ArrivalLine } from "./arrivalDraft";

export const COSTS_LABEL = "Coûts";

function lineRequest(line: ArrivalLine): LineRequest {
  if (line.lotPrice === null) {
    throw new Error(`Prix du lot absent pour « ${line.article.name} » (contrôle sauté ?)`);
  }
  if (line.mode === "roll") {
    return {
      article_id: line.article.id,
      quantity: String(line.rolls),
      unit: "PIECE",
      line_total: line.lotPrice,
    };
  }
  const quantity = parseEntryQuantity(line.meters, "METER");
  if (!quantity.ok) throw new Error(`Quantité illisible : ${quantity.error} (contrôle sauté ?)`);
  return {
    article_id: line.article.id,
    quantity: quantity.value,
    unit: "METER",
    line_total: line.lotPrice,
  };
}

/** Les coûts, s'il y en a : un seul frais « other », libellé = notes ou « Coûts ». */
export function feeRequests(draft: ArrivalDraft): FeeRequest[] {
  if (draft.costAmount === null || draft.costAmount === 0) return [];
  const note = draft.costNote.trim();
  return [{ kind: "other", amount: draft.costAmount, label: note === "" ? COSTS_LABEL : note }];
}

function payments(draft: ArrivalDraft, cashModeId: string, total: number) {
  if (draft.payment === "credit") {
    const deposit = draft.deposit ?? 0;
    return deposit === 0 ? [] : [{ amount: deposit, mode_id: cashModeId, reference: null }];
  }
  return [{ amount: total, mode_id: cashModeId, reference: null }];
}

const optional = (text: string) => (text.trim() === "" ? null : text.trim());

export function buildArrivalBody(
  draft: ArrivalDraft,
  cashModeId: string,
  today: string,
  confirmPriceGap: boolean,
): PurchaseCreate {
  if (draft.supplier === null) throw new Error("Arrivage sans fournisseur (contrôle sauté ?)");
  if (draft.lines.length === 0) throw new Error("Arrivage sans tissu (contrôle sauté ?)");
  const fees = feeRequests(draft);
  const costing = arrivalCosting(draft.lines, draft.costAmount ?? 0);
  return {
    id: draft.purchaseId,
    lines: draft.lines.map(lineRequest),
    fees,
    payments: payments(draft, cashModeId, costing.total),
    purchase_date: draft.date === today ? null : draft.date,
    supplier_id: draft.supplier.id,
    invoice_ref: optional(draft.invoiceRef),
    note: null,
    confirm_price_gap: confirmPriceGap,
  };
}

/** Somme de quantités décimales servies (« 60.000 » + « 90.000 ») → « 150.000 », sans flottant. */
export function sumQuantities(values: readonly string[]): string {
  let total = 0n;
  for (const value of values) {
    const match = /^(\d+)(?:\.(\d{1,3}))?$/.exec(value);
    if (match === null) throw new Error(`Quantité servie illisible : « ${value} »`);
    const [, whole = "0", fraction = ""] = match;
    total += BigInt(whole) * 1000n + BigInt(fraction.padEnd(3, "0"));
  }
  return `${String(total / 1000n)}.${String(total % 1000n).padStart(3, "0")}`;
}

/** Ce que la liste du stock annonce après l'enregistrement (étape 4 bis). */
export interface RecordedArrival {
  number: string;
  fabrics: number;
  /** Mètres entrés en stock (chaîne décimale servie). */
  meters: string;
}

export function recordedArrivalOf(purchase: Purchase): RecordedArrival {
  for (const line of purchase.lines) {
    if (line.stock_unit !== "METER") {
      throw new Error(`Arrivage ${purchase.number} : ligne hors mètre (${line.stock_unit})`);
    }
  }
  return {
    number: purchase.number,
    fabrics: purchase.lines.length,
    meters: sumQuantities(purchase.lines.map((line) => line.stock_quantity)),
  };
}
