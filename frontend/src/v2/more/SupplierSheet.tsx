import { Wallet } from "lucide-react";
import type { SupplierSheet as Sheet } from "../../core/gateways/purchasingContract";
import { formatDate, formatMoney } from "../../shared/format";
import { ActionBar, Button, EmptyState, ListCard, ListCardRow } from "../../shared/ui";
import { HomePending } from "../home/HomePending";
import { useHomeLoad } from "../home/useHomeLoad";
import { SectionHeader } from "../ui/SectionHeader";
import { V2TopBar } from "../ui/V2TopBar";
import { useMoreDeps, type SupplierAccount } from "./moreDeps";
import { arrivalTitle } from "./supplierLines";
import {
  ARRIVALS,
  BALANCE,
  COST,
  NO_ARRIVAL,
  NO_PAYMENT,
  PAID,
  PAY_THIS,
  PAYMENTS,
  REMAINING,
  SETTLED,
  SHEET_FAILED,
  SHEET_OFFLINE,
} from "./supplierText";

export interface SupplierSheetProps {
  shopId: string;
  supplier: SupplierAccount;
  onBack: () => void;
  onPay: () => void;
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
  const tone = credit ? "text-credit-text" : "text-text";
  return (
    <span className="flex items-baseline justify-between gap-4">
      <span className={`text-body ${credit ? "text-credit-text" : "text-text-muted"}`}>
        {label}
      </span>
      <span className={`text-body font-semibold tabular-nums ${tone}`}>{value}</span>
    </span>
  );
}

/** Un arrivage du compte (P2) : coût, versé, reste — ou « Soldé ». */
function Arrival({ line }: { line: Sheet["account"][number] }) {
  return (
    <li className="flex flex-col gap-1 px-4 py-3">
      <span className="text-lead text-text">{arrivalTitle(line)}</span>
      <Line label={COST} value={formatMoney(line.total)} />
      <Line label={PAID} value={formatMoney(line.paid_total)} />
      {line.balance > 0 ? (
        <Line label={REMAINING} value={formatMoney(line.balance)} credit />
      ) : (
        <Line label={REMAINING} value={SETTLED} />
      )}
    </li>
  );
}

/**
 * Fiche d'un fournisseur (P2) : reste dû et téléphone, ses arrivages (coût, versé, reste ou
 * « Soldé »), ses paiements ; « Payer ce fournisseur » ouvre le paiement, fournisseur rempli.
 */
export function SupplierSheet({ shopId, supplier, onBack, onPay }: SupplierSheetProps) {
  const { purchasing } = useMoreDeps();
  const { load, retry } = useHomeLoad(`v2-supplier-sheet:${shopId}:${supplier.id}`, () =>
    purchasing.supplierSheet(shopId, supplier.id, {}),
  );
  return (
    <>
      <V2TopBar title={supplier.name} onBack={onBack} />
      {load.status !== "ready" ? (
        <HomePending
          load={load}
          retry={retry}
          label="Lecture du compte…"
          offlineMessage={SHEET_OFFLINE}
          failedMessage={SHEET_FAILED}
        />
      ) : (
        <Ready sheet={load.value} />
      )}
      <ActionBar>
        <Button size="lg" fullWidth icon={Wallet} onClick={onPay}>
          {PAY_THIS}
        </Button>
      </ActionBar>
    </>
  );
}

function Ready({ sheet }: { sheet: Sheet }) {
  return (
    <>
      <section aria-label={BALANCE} className="flex flex-col rounded-lg bg-surface p-4 shadow-card">
        <span className="text-body text-text-muted">{BALANCE}</span>
        <span className="text-amount font-bold tabular-nums text-credit-text">
          {formatMoney(sheet.balance)}
        </span>
        {sheet.supplier.phone !== null && (
          <span className="text-body text-text-muted">{sheet.supplier.phone}</span>
        )}
      </section>
      <SectionHeader title={ARRIVALS} />
      {sheet.account.length === 0 ? (
        <EmptyState message={NO_ARRIVAL} />
      ) : (
        <ul
          aria-label={ARRIVALS}
          className="m-0 list-none divide-y divide-border overflow-hidden rounded-lg bg-surface p-0 shadow-card"
        >
          {sheet.account.map((line) => (
            <Arrival key={line.id} line={line} />
          ))}
        </ul>
      )}
      <SectionHeader title={PAYMENTS} />
      {sheet.payments.length === 0 ? (
        <EmptyState message={NO_PAYMENT} />
      ) : (
        <ListCard label={PAYMENTS}>
          {sheet.payments.map((payment) => (
            <ListCardRow
              key={payment.id}
              title={`${formatDate(payment.paid_on)} · ${payment.mode_name ?? "Paiement"}`}
              subtitle={[payment.invoice_ref ?? payment.purchase_number, payment.reference]
                .filter((part) => part !== null && part !== "")
                .join(" · ")}
              amount={payment.amount}
            />
          ))}
        </ListCard>
      )}
    </>
  );
}
