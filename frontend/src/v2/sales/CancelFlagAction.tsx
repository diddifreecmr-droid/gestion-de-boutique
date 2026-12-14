import { useState } from "react";
import { Ban } from "lucide-react";
import { ApiError } from "../../core/api/errors";
import type { SaleResult } from "../../core/gateways/salesContract";
import { asError } from "../../features/sales/asError";
import { actionErrorMessage } from "../../features/sales/saleErrorMessage";
import { Button, ConfirmDialog, TextField } from "../../shared/ui";
import { useV2SalesApi } from "./salesApi";

export const CANCEL_SALE = "Annuler la vente";
export const CANCEL_TITLE = "Annuler cette vente ?";
export const CANCEL_TEXT =
  "La vente restera dans la liste, marquée « Annulée », et le gérant la verra. " +
  "Le stock et les créances ne changent pas pour l'instant.";
export const REASON_LABEL = "Motif (facultatif)";
export const ALREADY_CANCELLED =
  "Cette vente est déjà annulée ou signalée : elle ne peut plus être annulée. " +
  "Revenez à la liste pour voir son état à jour.";

/** 422 `INVALID_STATE_TRANSITION` : phrase dédiée ; sinon le message commun des actions. */
function flagErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.code === "INVALID_STATE_TRANSITION") {
    return ALREADY_CANCELLED;
  }
  return actionErrorMessage(error, "Annulation");
}

/**
 * « Annuler la vente » (T6, décision 1) : confirmation avec motif facultatif, puis
 * `POST /sales/{id}/cancel-flag`. Un refus du serveur ou une coupure est dit en clair
 * (`role="alert"`) ; la vente reste ouverte, rien n'est perdu.
 */
export function CancelFlagAction({
  shopId,
  sale,
  onFlagged,
}: {
  shopId: string;
  sale: SaleResult;
  onFlagged: (sale: SaleResult) => void;
}) {
  const api = useV2SalesApi();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [fatal, setFatal] = useState<unknown>(null);
  if (fatal !== null) throw asError(fatal);

  const confirm = async () => {
    setOpen(false);
    setSending(true);
    setMessage(null);
    try {
      const trimmed = reason.trim();
      onFlagged(await api.flagCancel(shopId, sale.id, trimmed === "" ? null : trimmed));
    } catch (error) {
      try {
        setMessage(flagErrorMessage(error));
      } catch (unexpected) {
        setFatal(unexpected);
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <Button
        variant="danger"
        icon={Ban}
        fullWidth
        loading={sending}
        onClick={() => {
          setOpen(true);
        }}
      >
        {CANCEL_SALE}
      </Button>
      {message !== null && (
        <p role="alert" className="m-0 text-body text-danger-text">
          {message}
        </p>
      )}
      <ConfirmDialog
        open={open}
        title={CANCEL_TITLE}
        confirmLabel={CANCEL_SALE}
        confirmIcon={Ban}
        onConfirm={() => void confirm()}
        onCancel={() => {
          setOpen(false);
        }}
      >
        <div className="flex flex-col gap-3">
          <p className="m-0">{CANCEL_TEXT}</p>
          <TextField
            label={REASON_LABEL}
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
            }}
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}
