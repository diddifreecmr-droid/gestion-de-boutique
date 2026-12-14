import { useState } from "react";
import { CircleCheck } from "lucide-react";
import { businessDay } from "../../features/sales/buildCommand";
import { HomePending } from "../home/HomePending";
import { AddDebtForm } from "./AddDebtForm";
import { CreditList } from "./CreditList";
import { CreditTopBar } from "./CreditTopBar";
import { useCreditDeps, type CustomerPayment } from "./creditDeps";
import {
  debtDoneDetail,
  debtDoneTitle,
  MODES_FAILED,
  MODES_OFFLINE,
  PAYMENT_TITLE,
} from "./creditText";
import type { PickedCustomer } from "./customerPick";
import { CustomerSheet } from "./CustomerSheet";
import { PaymentDone } from "./PaymentDone";
import { PaymentForm } from "./PaymentForm";
import { useCreditModes } from "./useCreditModes";
import { useDebtors } from "./useDebtors";
import type { PaymentSent } from "./usePaymentSubmit";

type View =
  | { kind: "list" }
  | { kind: "sheet"; customer: PickedCustomer }
  | { kind: "pay"; customer: PickedCustomer | null; round: number }
  | { kind: "paid"; result: CustomerPayment; sent: PaymentSent }
  | { kind: "debt" };

interface Notice {
  title: string;
  detail: string;
}

/** Message de retour à la liste (G3) : annoncé (role=status), teinte primary. */
function NoticeBanner({ notice }: { notice: Notice }) {
  return (
    <div role="status" className="flex items-start gap-3 rounded-lg bg-primary-soft px-4 py-3">
      <CircleCheck aria-hidden="true" className="size-6 shrink-0 text-primary" />
      <p className="m-0 flex flex-col">
        <span className="text-label font-semibold text-primary">{notice.title}</span>
        <span className="text-body text-text">{notice.detail}</span>
      </p>
    </div>
  );
}

/**
 * Créances v2 du gérant (G0 à G3) : la liste, la fiche d'un client, le versement (client déjà
 * rempli depuis la fiche) et « Ajouter une dette ». Tout changement relit la liste.
 */
export function OwnerCredit({ shopId }: { shopId: string }) {
  const { now } = useCreditDeps();
  const debtors = useDebtors(shopId);
  const modes = useCreditModes(shopId);
  const [view, setView] = useState<View>({ kind: "list" });
  const [notice, setNotice] = useState<Notice | null>(null);
  const toList = () => {
    setView({ kind: "list" });
    debtors.retry();
  };
  const toPay = (customer: PickedCustomer | null) => {
    setView({ kind: "pay", customer, round: Date.now() });
  };

  if (view.kind === "sheet") {
    const balance =
      debtors.load.status === "ready"
        ? debtors.load.value.balances.find((b) => b.id === view.customer.id)
        : undefined;
    return (
      <CustomerSheet
        shopId={shopId}
        customer={view.customer}
        credits={balance?.credits ?? []}
        onBack={toList}
        onPay={() => {
          toPay(view.customer);
        }}
      />
    );
  }
  if (view.kind === "debt") {
    return (
      <AddDebtForm
        shopId={shopId}
        today={businessDay(now())}
        onBack={toList}
        onRecorded={(receivable) => {
          setNotice({
            title: debtDoneTitle(receivable.customer.name),
            detail: debtDoneDetail(receivable.initial_amount, receivable.opened_on),
          });
          toList();
        }}
      />
    );
  }
  if (view.kind === "paid") {
    return (
      <PaymentDone
        result={view.result}
        sent={view.sent}
        onNew={() => {
          toPay(null);
        }}
        onBack={toList}
      />
    );
  }
  if (view.kind === "pay") {
    return (
      <>
        <CreditTopBar title={PAYMENT_TITLE} onBack={toList} />
        {modes.load.status !== "ready" ? (
          <HomePending
            load={modes.load}
            retry={modes.retry}
            label="Préparation du versement…"
            offlineMessage={MODES_OFFLINE}
            failedMessage={MODES_FAILED}
          />
        ) : (
          <PaymentForm
            key={view.round}
            shopId={shopId}
            modes={modes.load.value}
            heading={false}
            {...(view.customer === null ? {} : { initial: view.customer })}
            onRecorded={(result, sent) => {
              setView({ kind: "paid", result, sent });
            }}
          />
        )}
      </>
    );
  }
  return (
    <CreditList
      shopId={shopId}
      debtors={debtors}
      notice={notice === null ? null : <NoticeBanner notice={notice} />}
      onPay={() => {
        setNotice(null);
        toPay(null);
      }}
      onAddDebt={() => {
        setNotice(null);
        setView({ kind: "debt" });
      }}
      onOpen={(customer) => {
        setNotice(null);
        setView({ kind: "sheet", customer });
      }}
    />
  );
}
