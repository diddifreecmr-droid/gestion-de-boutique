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
import { typedQuantity, type ArrivalDraft, type ArrivalLine } from "./arrivalDraft";

export const COSTS_LABEL = "Coûts";

/** Unité comptée envoyée : la pièce (Prêt-à-porter) ou la moto (`UNIT`, Motos). */
export type CountUnit = "PIECE" | "UNIT";

function lineRequest(line: ArrivalLine, countUnit: CountUnit): LineRequest {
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
  const unit = line.mode === "piece" ? countUnit : "METER";
  const quantity = parseEntryQuantity(typedQuantity(line), unit);
  if (!quantity.ok) throw new Error(`Quantité illisible : ${quantity.error} (contrôle sauté ?)`);
  return { article_id: line.article.id, quantity: quantity.value, unit, line_total: line.lotPrice };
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
  countUnit: CountUnit = "PIECE",
): PurchaseCreate {
  if (draft.supplier === null) throw new Error("Arrivage sans fournisseur (contrôle sauté ?)");
  if (draft.lines.length === 0) throw new Error("Arrivage sans article (contrôle sauté ?)");
  const fees = feeRequests(draft);
  const costing = arrivalCosting(draft.lines, draft.costAmount ?? 0);
  return {
    id: draft.purchaseId,
    lines: draft.lines.map((line) => lineRequest(line, countUnit)),
    // Lieu de réception choisi (Motos) ; absent : le réglage de la boutique (Garoua…).
    ...(draft.receptionId === null ? {} : { location_id: draft.receptionId }),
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

/** Unités de stock qu'un arrivage v2 fait entrer : mètres, pièces ou motos (`UNIT`). */
export type RecordedUnit = "METER" | "PIECE" | "UNIT";

/** Ce que la liste du stock annonce après l'enregistrement (étape 4 bis). */
export interface RecordedArrival {
  number: string;
  /** Nombre d'articles (tissus, articles) de l'arrivage. */
  fabrics: number;
  /** Quantité entrée en stock, dans `unit` (chaîne décimale servie). */
  meters: string;
  unit: RecordedUnit;
}

export function recordedArrivalOf(purchase: Purchase): RecordedArrival {
  const units = new Set(purchase.lines.map((line) => line.stock_unit));
  const [unit] = [...units];
  if (units.size !== 1 || (unit !== "METER" && unit !== "PIECE" && unit !== "UNIT")) {
    throw new Error(
      `Arrivage ${purchase.number} : unités de stock inattendues (${[...units].join(", ")})`,
    );
  }
  return {
    number: purchase.number,
    fabrics: purchase.lines.length,
    meters: sumQuantities(purchase.lines.map((line) => line.stock_quantity)),
    unit,
  };
}
