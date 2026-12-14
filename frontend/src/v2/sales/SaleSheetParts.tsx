import { useId } from "react";
import type { SaleResult } from "../../core/gateways/salesContract";
import { amountText } from "../profile/amounts";
import { formatDate, formatMoney } from "../../shared/format";
import { SummaryCard } from "../../shared/ui";
import { modeText } from "../home/homeSales";
import { useV2Profile } from "../profile/v2ProfileContext";
import type { SaleRefsV2 } from "./salesRefs";
import { vehicleLineTexts } from "./soldDetails";

export const NO_PAYMENT_YET = "Aucun paiement à la vente.";

/**
 * Articles de la vente : nom, quantité × prix de l'unité, couleur et châssis (Motos), « Détail »
 * libre (Prêt-à-porter), total de ligne ; aucun coût (T5).
 */
export function SaleLines({ sale }: { sale: SaleResult }) {
  const id = useId();
  const { vehicleLine } = useV2Profile();
  return (
    <section
      aria-labelledby={id}
      className="flex flex-col gap-3 rounded-lg bg-surface p-4 shadow-card"
    >
      <h2 id={id} className="m-0 text-title-sm font-semibold text-text">
        Articles
      </h2>
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {sale.lines.map((line, index) => (
          <li
            key={index}
            className="flex flex-col gap-1 border-t border-border pt-3 first:border-0 first:pt-0"
          >
            <p className="m-0 flex items-baseline justify-between gap-4 text-lead text-text">
              <span className="break-words">{line.article_name}</span>
              <strong className="shrink-0 tabular-nums">{formatMoney(line.line_total)}</strong>
            </p>
            <p className="m-0 text-body text-text-muted">
              {amountText(line.stock_quantity, line.stock_unit)} × {formatMoney(line.unit_price)}
            </p>
            {vehicleLine &&
              vehicleLineTexts(line).map((text, at) => (
                <p key={at} className="m-0 text-body text-text-muted">
                  {text}
                </p>
              ))}
            {(line.note ?? "") !== "" && (
              <p className="m-0 text-body text-text-muted">Détail : {line.note}</p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Paiements (vrai nom du mode, référence) puis Total / Versé / Reste à payer ; crédit : rappel. */
export function SalePayments({ sale, refs }: { sale: SaleResult; refs: SaleRefsV2 }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <h2 id={id} className="m-0 text-title-sm font-semibold text-text">
        Paiement · {modeText(sale, refs.modes)}
      </h2>
      {sale.payments.length === 0 ? (
        <p className="m-0 text-body text-text-muted">{NO_PAYMENT_YET}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-1 p-0 text-body text-text">
          {sale.payments.map((payment) => (
            <li key={payment.id} className="flex justify-between gap-4">
              <span className="break-words">
                {refs.modes.get(payment.mode_id) ?? "Mode inconnu"}
                {payment.reference === null ? "" : ` (${payment.reference})`}
              </span>
              <span className="shrink-0 tabular-nums">{formatMoney(payment.amount)}</span>
            </li>
          ))}
        </ul>
      )}
      {sale.credit?.reminder_on != null && (
        <p className="m-0 text-body text-text-muted">
          Rappel prévu le {formatDate(sale.credit.reminder_on)}
        </p>
      )}
      {sale.credit?.terms != null && sale.credit.terms !== "" && (
        <p className="m-0 text-body text-text-muted">Conditions : {sale.credit.terms}</p>
      )}
      {sale.note !== null && sale.note !== "" && (
        <p className="m-0 text-body text-text-muted">Note : {sale.note}</p>
      )}
      <SummaryCard
        lines={[
          { label: "Total", amount: sale.total },
          { label: "Versé", amount: sale.paid },
        ]}
        due={sale.remaining}
      />
    </section>
  );
}
