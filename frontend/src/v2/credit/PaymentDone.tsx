import { ArrowLeft, CircleCheck, Plus } from "lucide-react";
import { formatDate, formatMoney } from "../../shared/format";
import { Button, ListCard, ListCardRow } from "../../shared/ui";
import type { CustomerPayment } from "./creditDeps";
import {
  allocationDetail,
  ALLOCATIONS_LABEL,
  BACK_TO_LIST,
  collectedBy,
  DONE_TITLE,
  DUE_LABEL,
  MODE_LABEL,
  NEW_PAYMENT,
  ORDER_NOTE_LABEL,
  RECEIVED_LABEL,
} from "./creditText";
import type { PaymentSent } from "./usePaymentSubmit";

export interface PaymentDoneProps {
  result: CustomerPayment;
  sent: PaymentSent;
  onNew: () => void;
  /** Gérant : retour à la liste des créances. */
  onBack?: () => void;
}

function Line({
  label,
  value,
  credit = false,
}: {
  label: string;
  value: string;
  credit?: boolean;
}) {
  const tone = credit ? "text-credit-text" : "";
  return (
    <p className={`m-0 flex items-baseline justify-between gap-4 ${tone}`}>
      <span className={`text-body ${credit ? "" : "text-text-muted"}`}>{label}</span>
      <strong className="text-body font-semibold tabular-nums">{value}</strong>
    </p>
  );
}

/**
 * « Versement enregistré » (V3) : montant reçu, mode, note « Commande », nouveau reste, puis
 * les achats auxquels le versement a été appliqué (du plus ancien au plus récent, T12).
 */
export function PaymentDone({ result, sent, onNew, onBack }: PaymentDoneProps) {
  return (
    <section aria-labelledby="v2-payment-done" className="flex flex-col gap-4">
      <CircleCheck aria-hidden="true" className="size-12 text-success-text" />
      <h1 id="v2-payment-done" className="m-0 text-title font-bold text-text">
        {DONE_TITLE}
      </h1>
      <p className="m-0 text-body text-text-muted">
        {`${sent.customer.name} · ${formatDate(sent.paidOn)} · ${collectedBy(result.collected_by)}`}
      </p>
      <div className="flex flex-col gap-2 rounded-lg bg-surface p-4 shadow-card">
        <Line label={RECEIVED_LABEL} value={formatMoney(result.amount)} />
        <Line label={MODE_LABEL} value={sent.modeLabel} />
        {result.order_note !== null && <Line label={ORDER_NOTE_LABEL} value={result.order_note} />}
        <Line label={DUE_LABEL} value={formatMoney(result.remaining_total)} credit />
      </div>
      <ListCard label={ALLOCATIONS_LABEL}>
        {result.allocations.map((part) => (
          <ListCardRow
            key={part.installment_id}
            title={part.sale_number ?? `Dette · reçu ${part.number}`}
            subtitle={allocationDetail(part.remaining)}
            amount={part.amount}
          />
        ))}
      </ListCard>
      <Button size="lg" fullWidth icon={Plus} onClick={onNew}>
        {NEW_PAYMENT}
      </Button>
      {onBack !== undefined && (
        <Button variant="secondary" fullWidth icon={ArrowLeft} onClick={onBack}>
          {BACK_TO_LIST}
        </Button>
      )}
    </section>
  );
}
