import type { ReactNode } from "react";
import { Wallet } from "lucide-react";
import { formatMoney } from "../../shared/format";
import { Button, EmptyState, ListCard, ListCardRow } from "../../shared/ui";
import { HomePending } from "../home/HomePending";
import { useV2Profile } from "../profile/v2ProfileContext";
import type { HomeLoad } from "../home/useHomeLoad";
import { SectionHeader } from "../ui/SectionHeader";
import { V2TopBar } from "../ui/V2TopBar";
import type { SupplierAccount } from "./moreDeps";
import {
  arrivalSubtitle,
  arrivalTitle,
  suppliersDue,
  totalDue,
  unpaidSubtitle,
  type SuppliersData,
} from "./supplierLines";
import {
  ARRIVALS,
  ARRIVALS_META,
  LIST_FAILED,
  LIST_OFFLINE,
  NO_ARRIVAL,
  NO_SUPPLIER_DUE,
  PAY_SUPPLIER,
  SUPPLIERS_TITLE,
  SUPPLIERS_TO_PAY,
  TO_PAY,
} from "./supplierText";

export interface SuppliersListProps {
  data: HomeLoad<SuppliersData>;
  /** Message de retour (« Paiement enregistré… », P4), sous la barre du haut. */
  notice?: ReactNode;
  onBack: () => void;
  onPay: () => void;
  onOpen: (supplier: SupplierAccount) => void;
}

/**
 * Arrivages et fournisseurs (P1, P4) : « À payer aux fournisseurs », « Payer un fournisseur »,
 * les fournisseurs qui ont un reste dû, puis les arrivages (bon, date, fournisseur, tissus et
 * métrage, coût total).
 */
export function SuppliersList({ data, notice, onBack, onPay, onOpen }: SuppliersListProps) {
  return (
    <>
      <V2TopBar title={SUPPLIERS_TITLE} onBack={onBack} />
      {notice}
      {data.load.status !== "ready" ? (
        <HomePending
          load={data.load}
          retry={data.retry}
          label="Lecture des fournisseurs…"
          offlineMessage={LIST_OFFLINE}
          failedMessage={LIST_FAILED}
        />
      ) : (
        <Ready data={data.load.value} onPay={onPay} onOpen={onOpen} />
      )}
    </>
  );
}

function Ready({
  data,
  onPay,
  onOpen,
}: { data: SuppliersData } & Pick<SuppliersListProps, "onPay" | "onOpen">) {
  const due = suppliersDue(data.suppliers);
  const { item } = useV2Profile();
  return (
    <>
      <p className="m-0 flex flex-col gap-1 rounded-lg bg-surface p-4 shadow-card">
        <span className="text-body text-text-muted">{TO_PAY}</span>
        <span className="text-amount font-bold tabular-nums text-credit-text">
          {formatMoney(totalDue(data.suppliers))}
        </span>
      </p>
      <Button size="lg" fullWidth icon={Wallet} onClick={onPay}>
        {PAY_SUPPLIER}
      </Button>
      <SectionHeader title={SUPPLIERS_TO_PAY} />
      {due.length === 0 ? (
        <EmptyState message={NO_SUPPLIER_DUE} />
      ) : (
        <ListCard label={SUPPLIERS_TO_PAY}>
          {due.map((supplier) => (
            <ListCardRow
              key={supplier.id}
              title={supplier.name}
              subtitle={unpaidSubtitle(supplier.id, data.purchases)}
              amount={supplier.balance}
              onOpen={() => {
                onOpen(supplier);
              }}
            />
          ))}
        </ListCard>
      )}
      <SectionHeader title={ARRIVALS} meta={ARRIVALS_META} />
      {data.purchases.length === 0 ? (
        <EmptyState message={NO_ARRIVAL} />
      ) : (
        <ListCard label={ARRIVALS}>
          {data.purchases.map((purchase) => (
            <ListCardRow
              key={purchase.id}
              title={arrivalTitle(purchase)}
              subtitle={arrivalSubtitle(purchase, data.suppliers, item)}
              amount={purchase.total}
              cancelled={purchase.status !== "valid"}
            />
          ))}
        </ListCard>
      )}
    </>
  );
}
