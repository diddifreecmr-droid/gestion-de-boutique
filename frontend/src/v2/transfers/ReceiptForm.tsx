import { useState } from "react";
import { Check } from "lucide-react";
import { Button, TextField } from "../../shared/ui";
import { countAmount } from "../profile/amounts";
import { useV2Profile } from "../profile/v2ProfileContext";
import { SectionHeader } from "../ui/SectionHeader";
import { useTransferDeps, type Transfer } from "./transferDeps";
import { receiptDefaults, receivedOf } from "./transferLines";
import { CONFIRM_RECEIPT, RECEIVE_FAILED, RECEIVED_TITLE } from "./transferText";
import { useTransferAction } from "./useTransferAction";

export interface ReceiptFormProps {
  shopId: string;
  transfer: Transfer;
  onReceived: (transfer: Transfer) => void;
}

/**
 * Recevoir (deplacements.md § 3 ; Figma « 4. Recevoir ») : pour chaque modèle encore en route,
 * le nombre reçu pré-rempli à ce qui reste, modifiable vers le bas ; « Confirmer la réception ».
 * Le reçu entre au lieu d'arrivée ; le reste reste « En route ».
 */
export function ReceiptForm({ shopId, transfer, onReceived }: ReceiptFormProps) {
  const { receive } = useTransferDeps();
  const { counted } = useV2Profile();
  const [counts, setCounts] = useState(() => receiptDefaults(transfer));
  const [tried, setTried] = useState(false);
  const action = useTransferAction(RECEIVE_FAILED, onReceived);
  const open = transfer.lines.filter((line) => Number(line.remaining) > 0);
  const values = open.map((line) =>
    receivedOf(counts[line.article_id] ?? "", Number(line.remaining)),
  );
  const total = values.reduce<number>((sum, value) => sum + (value ?? 0), 0);
  const remaining = Number(transfer.total_remaining);
  const to = transfer.to_location.name;
  const confirm = () => {
    setTried(true);
    if (values.some((value) => value === null)) return;
    if (total === 0) {
      action.setMessage("Indiquez au moins une moto reçue.");
      return;
    }
    const lines = open.map((line, index) => ({
      article_id: line.article_id,
      quantity: String(values[index] ?? 0),
    }));
    void action.run(() => receive(shopId, transfer.id, { version: transfer.version, lines }));
  };
  return (
    <section aria-label={`${RECEIVED_TITLE} à ${to}`} className="flex flex-col gap-3">
      <SectionHeader title={`${RECEIVED_TITLE} à ${to}`} />
      {open.map((line, index) => (
        <TextField
          key={line.article_id}
          label={line.display_name}
          hint={`En route : ${countAmount(line.remaining, counted)}`}
          inputMode="numeric"
          suffix={counted.many}
          value={counts[line.article_id] ?? ""}
          error={
            tried && values[index] === null
              ? `De 0 à ${String(Number(line.remaining))}.`
              : undefined
          }
          onChange={(event) => {
            setCounts((current) => ({ ...current, [line.article_id]: event.target.value }));
          }}
        />
      ))}
      <p className="m-0 rounded-lg bg-surface p-4 text-body text-text shadow-card">
        {`Réception à ${to} : ${countAmount(String(total), counted)} sur ${String(remaining)}`}
        {total < remaining &&
          ` · ${countAmount(String(remaining - total), counted)} restera en route`}
      </p>
      {action.message !== null && (
        <p role="alert" className="m-0 rounded-lg bg-danger-soft p-4 text-body text-danger-text">
          {action.message}
        </p>
      )}
      <Button size="lg" fullWidth icon={Check} loading={action.running} onClick={confirm}>
        {CONFIRM_RECEIPT}
      </Button>
    </section>
  );
}
