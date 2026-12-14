import { useState } from "react";
import { XCircle } from "lucide-react";
import { formatDate } from "../../shared/format";
import { Button, ConfirmDialog, ListCard, ListCardRow } from "../../shared/ui";
import { HomePending } from "../home/HomePending";
import { countAmount } from "../profile/amounts";
import { useV2Profile } from "../profile/v2ProfileContext";
import { SectionHeader } from "../ui/SectionHeader";
import { V2TopBar } from "../ui/V2TopBar";
import { ReceiptForm } from "./ReceiptForm";
import { TransferBadge } from "./TransferBadge";
import { useTransferDeps, type Transfer } from "./transferDeps";
import { isReceivable, routeTitle } from "./transferLines";
import * as T from "./transferText";
import { useTransfer } from "./useTransfers";
import { useTransferAction } from "./useTransferAction";

export interface TransferDetailProps {
  shopId: string;
  transferId: string;
  onBack: () => void;
}

/**
 * Un déplacement (Figma « 4 » à « 5 ») : départ → arrivée, date, note, état ; par modèle,
 * envoyées et reçues ; « Confirmer la réception » tant qu'il reste des motos en route ;
 * « Annuler le déplacement » (avec confirmation) tant que rien n'est reçu, si le serveur le
 * permet à l'acteur (`can_cancel`).
 */
export function TransferDetail({ shopId, transferId, onBack }: TransferDetailProps) {
  const data = useTransfer(shopId, transferId);
  const [changed, setChanged] = useState<Transfer | null>(null);
  const shown = changed ?? (data.load.status === "ready" ? data.load.value : null);
  return (
    <>
      <V2TopBar
        title={shown === null ? T.TRANSFERS_TITLE : `Déplacement ${shown.number}`}
        onBack={onBack}
      />
      {shown === null ? (
        <HomePending
          load={data.load.status === "ready" ? { status: "loading" } : data.load}
          retry={data.retry}
          label={T.DETAIL_LOADING}
          offlineMessage={T.LIST_OFFLINE}
          failedMessage={T.LIST_FAILED}
        />
      ) : (
        <Sheet key={shown.version} shopId={shopId} transfer={shown} onChanged={setChanged} />
      )}
    </>
  );
}

interface SheetProps {
  shopId: string;
  transfer: Transfer;
  onChanged: (transfer: Transfer) => void;
}

function Sheet({ shopId, transfer, onChanged }: SheetProps) {
  const { counted } = useV2Profile();
  const { cancel } = useTransferDeps();
  const [asking, setAsking] = useState(false);
  const cancelling = useTransferAction(T.CANCEL_FAILED, onChanged);
  const facts = [routeTitle(transfer), formatDate(transfer.created_at), transfer.note]
    .filter((part): part is string => part !== null && part !== "")
    .join(" · ");
  return (
    <>
      <div className="flex flex-col items-start gap-2">
        <TransferBadge status={transfer.status} />
        <p className="m-0 text-body text-text-muted">{facts}</p>
      </div>
      <SectionHeader title={T.BY_MODEL} />
      <ListCard label={T.BY_MODEL}>
        {transfer.lines.map((line) => (
          <ListCardRow
            key={line.article_id}
            title={line.display_name}
            subtitle={`Envoyées : ${line.sent} · Reçues : ${line.received}`}
            badge={
              <span className="text-body font-semibold tabular-nums text-text">
                {countAmount(line.sent, counted)}
              </span>
            }
          />
        ))}
      </ListCard>
      {isReceivable(transfer) && (
        <ReceiptForm shopId={shopId} transfer={transfer} onReceived={onChanged} />
      )}
      {cancelling.message !== null && (
        <p role="alert" className="m-0 rounded-lg bg-danger-soft p-4 text-body text-danger-text">
          {cancelling.message}
        </p>
      )}
      {transfer.can_cancel && (
        <Button
          variant="ghost"
          fullWidth
          icon={XCircle}
          onClick={() => {
            setAsking(true);
          }}
        >
          {T.CANCEL_TRANSFER}
        </Button>
      )}
      <ConfirmDialog
        open={asking}
        title={`${T.CANCEL_TRANSFER} ${transfer.number} ?`}
        confirmLabel={T.CANCEL_TRANSFER}
        cancelLabel={T.KEEP_TRANSFER}
        onConfirm={() => {
          setAsking(false);
          void cancelling.run(() => cancel(shopId, transfer.id, transfer.version));
        }}
        onCancel={() => {
          setAsking(false);
        }}
      >
        {`Rien n'a encore été reçu. Les motos reviennent dans le stock de ${transfer.from_location.name}.`}
      </ConfirmDialog>
    </>
  );
}
