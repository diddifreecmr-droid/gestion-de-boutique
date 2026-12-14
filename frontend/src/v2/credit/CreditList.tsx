import { useState, type ReactNode } from "react";
import { Plus, Wallet } from "lucide-react";
import { useLookup } from "../../features/sales/useLookup";
import { formatMoney } from "../../shared/format";
import { Badge, Button, EmptyState, ListCard, ListCardRow, SearchField } from "../../shared/ui";
import { HomePending } from "../home/HomePending";
import type { HomeLoad } from "../home/useHomeLoad";
import { useCreditDeps } from "./creditDeps";
import {
  ADD_DEBT,
  clientsText,
  DEBTORS_LABEL,
  lastPaymentText,
  LIST_FAILED,
  LIST_OFFLINE,
  LIST_TITLE,
  NO_DEBTOR,
  PAYMENT_TITLE,
  SEARCH_LABEL,
  SETTLED,
  sinceText,
  TO_RECEIVE,
} from "./creditText";
import { matchesQuery, type CustomerBalance } from "./customerBalances";
import { pickedOf, pickedOfRef, type PickedCustomer } from "./customerPick";
import type { Debtors } from "./useDebtors";

export interface CreditListProps {
  shopId: string;
  debtors: HomeLoad<Debtors>;
  /** Message de retour (« Dette enregistrée… », G3), au-dessus du titre. */
  notice?: ReactNode;
  onPay: () => void;
  onAddDebt: () => void;
  onOpen: (customer: PickedCustomer) => void;
}

/** Clients soldés retrouvés par la recherche (le serveur), hors de la liste des débiteurs. */
function SettledRows({
  shopId,
  query,
  known,
  onOpen,
}: Pick<CreditListProps, "shopId" | "onOpen"> & { query: string; known: Set<string> }) {
  const { gateway } = useCreditDeps();
  const lookup = useLookup(query, () => gateway.searchCustomers(shopId, query));
  if (lookup.status !== "ready") return null;
  return (
    <>
      {lookup.value
        .filter((customer) => !known.has(customer.id))
        .map((customer) => (
          <ListCardRow
            key={customer.id}
            title={customer.name}
            subtitle={customer.phone}
            badge={<Badge status="success">{SETTLED}</Badge>}
            onOpen={() => {
              onOpen(pickedOf(customer));
            }}
          />
        ))}
    </>
  );
}

function subtitleOf(balance: CustomerBalance): string {
  const parts = balance.phone === null ? [] : [balance.phone]; // sans numéro (B11) : rien
  parts.push(sinceText(balance.sinceDays));
  if (balance.lastPaymentOn !== null) parts.push(lastPaymentText(balance.lastPaymentOn));
  return parts.join(" · ");
}

/**
 * Liste du gérant (G0) : « À recevoir » (toute la boutique), « Enregistrer un versement »,
 * « Ajouter une dette », la recherche et une ligne par client qui doit (reste décroissant).
 * Pas de filtre ; un client soldé sort de la liste et se retrouve par la recherche.
 */
export function CreditList(props: CreditListProps) {
  const { shopId, debtors, notice, onPay, onAddDebt, onOpen } = props;
  const [query, setQuery] = useState("");
  const q = query.trim();
  return (
    <>
      {notice}
      <h1 className="m-0 text-title font-bold text-text">{LIST_TITLE}</h1>
      {debtors.load.status === "ready" && (
        <p className="m-0 flex flex-col gap-1 rounded-lg bg-surface p-4 shadow-card">
          <span className="text-body text-text-muted">{TO_RECEIVE}</span>
          <span className="text-amount font-bold tabular-nums text-credit-text">
            {formatMoney(debtors.load.value.summary.total_due)}
          </span>
          <span className="text-body text-text-muted">
            {clientsText(debtors.load.value.summary.debtor_count)}
          </span>
        </p>
      )}
      <Button size="lg" fullWidth icon={Wallet} onClick={onPay}>
        {PAYMENT_TITLE}
      </Button>
      <Button variant="secondary" fullWidth icon={Plus} onClick={onAddDebt}>
        {ADD_DEBT}
      </Button>
      <SearchField
        label={SEARCH_LABEL}
        placeholder="Nom du client"
        value={query}
        onChange={setQuery}
      />
      {debtors.load.status !== "ready" ? (
        <HomePending
          load={debtors.load}
          retry={debtors.retry}
          label="Lecture des créances…"
          offlineMessage={LIST_OFFLINE}
          failedMessage={LIST_FAILED}
        />
      ) : (
        <Rows balances={debtors.load.value.balances} query={q} shopId={shopId} onOpen={onOpen} />
      )}
    </>
  );
}

function Rows({
  balances,
  query,
  shopId,
  onOpen,
}: Pick<CreditListProps, "shopId" | "onOpen"> & { balances: CustomerBalance[]; query: string }) {
  const shown = balances.filter((balance) => matchesQuery(balance, query));
  if (shown.length === 0 && query === "") return <EmptyState message={NO_DEBTOR} />;
  return (
    <ListCard label={DEBTORS_LABEL}>
      {shown.map((balance) => (
        <ListCardRow
          key={balance.id}
          title={balance.name}
          subtitle={subtitleOf(balance)}
          amount={balance.due}
          amountTone="credit"
          onOpen={() => {
            onOpen(pickedOfRef(balance));
          }}
        />
      ))}
      {query !== "" && (
        <SettledRows
          shopId={shopId}
          query={query}
          known={new Set(balances.map((balance) => balance.id))}
          onOpen={onOpen}
        />
      )}
    </ListCard>
  );
}
