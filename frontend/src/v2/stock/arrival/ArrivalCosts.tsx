import { formatMoney } from "../../../shared/format";
import { AmountField, SegmentedControl, TextField } from "../../../shared/ui";
import { SectionHeader } from "../../ui/SectionHeader";
import type { ArrivalCosting } from "./arrivalCosting";
import type { ArrivalDraft, SupplierPayment } from "./arrivalDraft";
import { finalCostText } from "./arrivalText";

export const COSTS_TITLE = "Coûts";
export const COST_AMOUNT_LABEL = "Montant";
export const COST_NOTE_LABEL = "Notes (facultatif)";
export const COSTS_HINT =
  "Transport, portage, manutention… ajoutés au coût au mètre de chaque tissu, selon la valeur du lot.";
export const FINAL_COST_TITLE = "Coût au mètre, coûts compris";
export const PAYMENT_TITLE = "Paiement du fournisseur";
export const PAYMENT_LABEL = "Paiement du fournisseur";
export const PAID_FULL = "Payé en entier";
export const ON_CREDIT = "À crédit";
export const DEPOSIT_LABEL = "Acompte déjà versé";
export const DEPOSIT_HINT = "0 si rien n'est versé";
export const REMAINING_LABEL = "Reste à payer";

const PAYMENTS = [
  { value: "full", label: PAID_FULL },
  { value: "credit", label: ON_CREDIT },
] as const satisfies readonly { value: SupplierPayment; label: string }[];

export interface ArrivalCostsProps {
  draft: ArrivalDraft;
  costing: ArrivalCosting;
  errors: { costAmount?: string | undefined; deposit?: string | undefined };
  onChange: (patch: Partial<ArrivalDraft>) => void;
}

/**
 * Étape 4 (Figma S4) : coûts (montant + notes, répartis au prorata de la valeur des lots),
 * coût au mètre coûts compris de chaque tissu, puis paiement du fournisseur : payé en entier,
 * ou à crédit avec l'acompte déjà versé et le « Reste à payer » calculé.
 */
export function ArrivalCosts({ draft, costing, errors, onChange }: ArrivalCostsProps) {
  const remaining = Math.max(0, costing.total - (draft.deposit ?? 0));
  return (
    <>
      <section aria-label={COSTS_TITLE} className="flex flex-col gap-4">
        <SectionHeader title={COSTS_TITLE} />
        <AmountField
          label={COST_AMOUNT_LABEL}
          hint={COSTS_HINT}
          value={draft.costAmount}
          error={errors.costAmount}
          onChange={(costAmount) => {
            onChange({ costAmount });
          }}
        />
        <TextField
          label={COST_NOTE_LABEL}
          autoComplete="off"
          value={draft.costNote}
          onChange={(event) => {
            onChange({ costNote: event.target.value });
          }}
        />
        {costing.fees > 0 && costing.lines.length > 0 && (
          <section
            aria-label={FINAL_COST_TITLE}
            className="flex flex-col gap-2 rounded-lg bg-surface p-4 shadow-card"
          >
            <h3 className="m-0 text-label font-semibold text-text">{FINAL_COST_TITLE}</h3>
            <dl className="m-0 flex flex-col gap-2">
              {costing.lines.map((line) => (
                <div key={line.key} className="flex items-baseline justify-between gap-4">
                  <dt className="text-body text-text-muted">{line.name}</dt>
                  <dd className="m-0 text-right text-body tabular-nums text-text">
                    {finalCostText(line)}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </section>
      <section aria-label={PAYMENT_TITLE} className="flex flex-col gap-4">
        <SectionHeader title={PAYMENT_TITLE} />
        <SegmentedControl<SupplierPayment>
          label={PAYMENT_LABEL}
          options={PAYMENTS}
          value={draft.payment}
          onChange={(payment) => {
            onChange({ payment });
          }}
        />
        {draft.payment === "credit" && (
          <>
            <AmountField
              label={DEPOSIT_LABEL}
              hint={DEPOSIT_HINT}
              value={draft.deposit}
              error={errors.deposit}
              onChange={(deposit) => {
                onChange({ deposit });
              }}
            />
            <p className="m-0 flex items-baseline justify-between gap-4 text-credit-text">
              <span className="text-lead">{REMAINING_LABEL}</span>
              <strong className="text-amount font-bold tabular-nums">
                {formatMoney(remaining)}
              </strong>
            </p>
          </>
        )}
      </section>
    </>
  );
}
