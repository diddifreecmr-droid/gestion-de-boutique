import { useState } from "react";
import { useNavigate } from "react-router";
import { useActiveShop } from "../../app/shopContext";
import { HomePending } from "../home/HomePending";
import { V2_SEGMENTS, v2Path } from "../shell/v2Paths";
import { NoticeBanner, type Notice } from "../ui/NoticeBanner";
import { V2TopBar } from "../ui/V2TopBar";
import type { SupplierAccount } from "./moreDeps";
import { SupplierPayForm } from "./SupplierPayForm";
import { SupplierSheet } from "./SupplierSheet";
import { SuppliersList } from "./SuppliersList";
import { MODES_FAILED, MODES_OFFLINE, paidDetail, paidTitle, PAY_TITLE } from "./supplierText";
import { useSupplierModes, useSuppliersData } from "./useSuppliersData";

type View =
  | { kind: "list" }
  | { kind: "sheet"; supplier: SupplierAccount }
  | { kind: "pay"; supplier: SupplierAccount | null; round: number };

/**
 * Arrivages et fournisseurs (P1 à P4, gérant) : la liste, la fiche d'un fournisseur et le
 * paiement (fournisseur déjà rempli depuis la fiche). Un paiement enregistré ramène à la liste
 * avec un message ; les restes dus sont relus.
 */
export function SuppliersPage() {
  const { shopId } = useActiveShop();
  const navigate = useNavigate();
  const data = useSuppliersData(shopId);
  const modes = useSupplierModes(shopId);
  const [view, setView] = useState<View>({ kind: "list" });
  const [notice, setNotice] = useState<Notice | null>(null);
  const toList = () => {
    setView({ kind: "list" });
    data.retry();
  };
  const toPay = (supplier: SupplierAccount | null) => {
    setNotice(null);
    setView({ kind: "pay", supplier, round: Date.now() });
  };

  if (view.kind === "sheet") {
    return (
      <SupplierSheet
        shopId={shopId}
        supplier={view.supplier}
        onBack={toList}
        onPay={() => {
          toPay(view.supplier);
        }}
      />
    );
  }
  if (view.kind === "pay") {
    if (modes.load.status !== "ready" || data.load.status !== "ready") {
      const pending = modes.load.status !== "ready" ? modes : data;
      return (
        <>
          <V2TopBar title={PAY_TITLE} onBack={toList} />
          <HomePending
            load={pending.load.status === "ready" ? { status: "loading" } : pending.load}
            retry={pending.retry}
            label="Préparation du paiement…"
            offlineMessage={MODES_OFFLINE}
            failedMessage={MODES_FAILED}
          />
        </>
      );
    }
    return (
      <SupplierPayForm
        key={view.round}
        shopId={shopId}
        modes={modes.load.value}
        suppliers={data.load.value.suppliers}
        initial={view.supplier}
        onBack={toList}
        onRecorded={(result, sent) => {
          setNotice({
            title: paidTitle(result.amount),
            detail: paidDetail(sent.supplier.name, sent.modeLabel, result.remaining_balance),
          });
          toList();
        }}
      />
    );
  }
  return (
    <SuppliersList
      data={data}
      notice={notice === null ? null : <NoticeBanner notice={notice} />}
      onBack={() => void navigate(v2Path(shopId, V2_SEGMENTS.more))}
      onPay={() => {
        toPay(null);
      }}
      onOpen={(supplier) => {
        setNotice(null);
        setView({ kind: "sheet", supplier });
      }}
    />
  );
}
