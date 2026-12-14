import { Phone, Wallet } from "lucide-react";
import type { Receivable, StatementLine } from "../../core/gateways/receivablesContract";
import { statementKind } from "../../features/receivables/labels";
import { formatDate, formatMoney } from "../../shared/format";
import { Button, EmptyState, ListCard, ListCardRow } from "../../shared/ui";
import { buttonClasses } from "../../shared/ui/buttonClasses";
import { HomePending } from "../home/HomePending";
import { useHomeLoad } from "../home/useHomeLoad";
import { SectionHeader } from "../ui/SectionHeader";
import { CreditTopBar } from "./CreditTopBar";
import { useCreditDeps } from "./creditDeps";
import {
  CALL,
  collectedBy,
  CREDITS_LABEL,
  DUE_LABEL,
  NO_CREDIT,
  NO_PAYMENT,
  NO_PHONE,
  PAYMENT_TITLE,
  PAYMENTS_LABEL,
  SHEET_FAILED,
  SHEET_OFFLINE,
} from "./creditText";
import type { PickedCustomer } from "./customerPick";

export interface CustomerSheetProps {
  shopId: string;
  customer: PickedCustomer;
  /** Ses créances en cours (liste du gérant) ; vide pour un client soldé. */
  credits: readonly Receivable[];
  onBack: () => void;
  onPay: () => void;
}

const PAYMENT_KINDS = new Set(["installment", "deposit"]);

/** Sous-ligne d'un versement : vente réglée, qui l'a encaissé, note « Commande ». */
function paymentDetail(line: StatementLine): string {
  const parts = [statementKind(line.kind)];
  if (line.sale_number !== undefined && line.sale_number !== null) parts.push(line.sale_number);
  if (line.collected_by !== undefined && line.collected_by !== null) {
    parts.push(collectedBy(line.collected_by));
  }
  if (line.order_note !== undefined && line.order_note !== null) parts.push(line.order_note);
  return parts.join(" · ");
}

function creditTitle(credit: Receivable): string {
  const what = credit.sale_number ?? credit.description ?? "Dette";
  return `${what} · ${formatDate(credit.opened_on)}`;
}

function creditSubtitle(credit: Receivable): string {
  const total = credit.sale_total ?? credit.initial_amount;
  return `Total ${formatMoney(total)} · versé ${formatMoney(total - credit.remaining)}`;
}

/**
 * Fiche d'un client (G1) : reste total, « Appeler », ses achats à crédit (total, versé, reste)
 * et ses versements (date, montant, qui l'a encaissé, commande réglée, note), puis
 * « Enregistrer un versement » avec le client déjà rempli.
 */
export function CustomerSheet({ shopId, customer, credits, onBack, onPay }: CustomerSheetProps) {
  const { gateway } = useCreditDeps();
  const { load, retry } = useHomeLoad(`v2-credit-sheet:${shopId}:${customer.id}`, () =>
    gateway.statement(shopId, customer.id),
  );
  const payments =
    load.status === "ready"
      ? load.value.lines.filter((line) => PAYMENT_KINDS.has(line.kind) && !line.cancelled).reverse()
      : [];
  return (
    <>
      <CreditTopBar title={customer.name} onBack={onBack} />
      {load.status !== "ready" ? (
        <HomePending
          load={load}
          retry={retry}
          label="Lecture du compte…"
          offlineMessage={SHEET_OFFLINE}
          failedMessage={SHEET_FAILED}
        />
      ) : (
        <section
          aria-label={DUE_LABEL}
          className="flex flex-col gap-2 rounded-lg bg-surface p-4 shadow-card"
        >
          <p className="m-0 flex flex-col">
            <span className="text-body text-text-muted">{DUE_LABEL}</span>
            <span className="text-amount font-bold tabular-nums text-credit-text">
              {formatMoney(load.value.total_due)}
            </span>
            <span className="text-body text-text-muted">{customer.phone ?? NO_PHONE}</span>
          </p>
          {customer.phone !== null && (
            <a
              href={`tel:${customer.phone}`}
              className={buttonClasses("secondary", "md", true, false)}
            >
              <Phone aria-hidden="true" className="size-6" />
              {CALL}
            </a>
          )}
        </section>
      )}
      <SectionHeader title={CREDITS_LABEL} />
      {credits.length === 0 ? (
        <EmptyState message={NO_CREDIT} />
      ) : (
        <ListCard label={CREDITS_LABEL}>
          {credits.map((credit) => (
            <ListCardRow
              key={credit.id}
              title={creditTitle(credit)}
              subtitle={creditSubtitle(credit)}
              amount={credit.remaining}
            />
          ))}
        </ListCard>
      )}
      <SectionHeader title={PAYMENTS_LABEL} />
      {load.status === "ready" && payments.length === 0 && <EmptyState message={NO_PAYMENT} />}
      {payments.length > 0 && (
        <ListCard label={PAYMENTS_LABEL}>
          {payments.map((line, index) => (
            <ListCardRow
              key={`${line.receivable_id}-${line.number ?? String(index)}`}
              title={formatDate(line.on)}
              subtitle={paymentDetail(line)}
              amount={line.amount}
            />
          ))}
        </ListCard>
      )}
      <Button size="lg" fullWidth icon={Wallet} onClick={onPay}>
        {PAYMENT_TITLE}
      </Button>
    </>
  );
}
