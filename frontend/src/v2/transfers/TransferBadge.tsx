import { Badge, type BadgeStatus } from "../../shared/ui";
import type { TransferStatus } from "./transferDeps";
import { STATUS_LABELS } from "./transferText";

const TONES: Readonly<Record<TransferStatus, BadgeStatus>> = {
  in_transit: "credit",
  partially_received: "warning",
  received: "success",
  cancelled: "danger",
};

/** État d'un déplacement : « En route », « Reçu en partie », « Reçu », « Annulé ». */
export function TransferBadge({ status }: { status: TransferStatus }) {
  return <Badge status={TONES[status]}>{STATUS_LABELS[status]}</Badge>;
}
