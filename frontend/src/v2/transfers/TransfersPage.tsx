import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { useActiveShop } from "../../app/shopContext";
import { useServices } from "../../core/services/servicesContext";
import { countAmount } from "../profile/amounts";
import { useV2Profile } from "../profile/v2ProfileContext";
import { V2_SEGMENTS, v2Path } from "../shell/v2Paths";
import { NoticeBanner, type Notice } from "../ui/NoticeBanner";
import { createTransferDeps, TransferContext, type Transfer } from "./transferDeps";
import { TransferDetail } from "./TransferDetail";
import { TransferForm } from "./TransferForm";
import { TransfersList } from "./TransfersList";
import { useTransferList } from "./useTransfers";

type View = { kind: "list" } | { kind: "new"; round: number } | { kind: "detail"; id: string };

/**
 * Déplacements de stock (deplacements.md ; Motos, gérant et comptable) : la liste, « Nouveau
 * déplacement » et un déplacement (réception, annulation). Un déplacement créé ramène à la
 * liste avec un message ; la liste est relue à chaque retour (le stock par lieu, lui, est relu
 * à l'ouverture de l'écran Stock).
 */
export function TransfersPage() {
  const services = useServices();
  const deps = useMemo(() => createTransferDeps(services), [services]);
  return (
    <TransferContext.Provider value={deps}>
      <Transfers />
    </TransferContext.Provider>
  );
}

function Transfers() {
  const { shopId, role } = useActiveShop();
  const { counted } = useV2Profile();
  const navigate = useNavigate();
  const data = useTransferList(shopId);
  const [view, setView] = useState<View>({ kind: "list" });
  const [notice, setNotice] = useState<Notice | null>(null);
  const toList = () => {
    setView({ kind: "list" });
    data.retry();
  };
  const created = (transfer: Transfer) => {
    setNotice({
      title: `Déplacement ${transfer.number} enregistré`,
      detail: `${countAmount(transfer.total_sent, counted)} en route de ${transfer.from_location.name} vers ${transfer.to_location.name}.`,
    });
    toList();
  };

  if (view.kind === "new") {
    return (
      <TransferForm
        key={view.round}
        shopId={shopId}
        role={role}
        onBack={toList}
        onCreated={created}
      />
    );
  }
  if (view.kind === "detail") {
    return <TransferDetail shopId={shopId} transferId={view.id} onBack={toList} />;
  }
  return (
    <TransfersList
      data={data}
      notice={notice === null ? null : <NoticeBanner notice={notice} />}
      onBack={() => void navigate(v2Path(shopId, V2_SEGMENTS.more))}
      onNew={() => {
        setNotice(null);
        setView({ kind: "new", round: Date.now() });
      }}
      onOpen={(transfer) => {
        setNotice(null);
        setView({ kind: "detail", id: transfer.id });
      }}
    />
  );
}
