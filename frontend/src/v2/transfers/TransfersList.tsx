import type { ReactNode } from "react";
import { Plus } from "lucide-react";
import { Button, EmptyState, ListCard, ListCardRow } from "../../shared/ui";
import { HomePending } from "../home/HomePending";
import type { HomeLoad } from "../home/useHomeLoad";
import { useV2Profile } from "../profile/v2ProfileContext";
import { SectionHeader } from "../ui/SectionHeader";
import { V2TopBar } from "../ui/V2TopBar";
import { TransferBadge } from "./TransferBadge";
import type { Transfer } from "./transferDeps";
import { groupTransfers, routeTitle, transferSubtitle } from "./transferLines";
import {
  LIST_FAILED,
  LIST_LOADING,
  LIST_OFFLINE,
  NEW_TRANSFER,
  NO_TRANSFER,
  STATUS_LABELS,
  TRANSFERS_TITLE,
} from "./transferText";

export interface TransfersListProps {
  data: HomeLoad<Transfer[]>;
  /** Message de retour (« Déplacement T-… enregistré »), sous la barre du haut. */
  notice?: ReactNode;
  onBack: () => void;
  onNew: () => void;
  onOpen: (transfer: Transfer) => void;
}

/**
 * Liste des déplacements (deplacements.md § 2 ; Figma « 3. Liste ») : « Nouveau déplacement »,
 * puis « En route » en haut, « Reçu en partie », « Reçu » (et « Annulé ») ; une ligne : départ
 * → arrivée, numéro, date, nombre de motos, état. Un appui ouvre le déplacement.
 */
export function TransfersList({ data, notice, onBack, onNew, onOpen }: TransfersListProps) {
  const { counted } = useV2Profile();
  return (
    <>
      <V2TopBar title={TRANSFERS_TITLE} onBack={onBack} />
      {notice}
      <Button size="lg" fullWidth icon={Plus} onClick={onNew}>
        {NEW_TRANSFER}
      </Button>
      {data.load.status !== "ready" ? (
        <HomePending
          load={data.load}
          retry={data.retry}
          label={LIST_LOADING}
          offlineMessage={LIST_OFFLINE}
          failedMessage={LIST_FAILED}
        />
      ) : data.load.value.length === 0 ? (
        <EmptyState message={NO_TRANSFER} />
      ) : (
        groupTransfers(data.load.value).map((group) => (
          <section key={group.status} className="flex flex-col gap-2">
            <SectionHeader title={STATUS_LABELS[group.status]} />
            <ListCard label={STATUS_LABELS[group.status]}>
              {group.items.map((transfer) => (
                <ListCardRow
                  key={transfer.id}
                  title={routeTitle(transfer)}
                  subtitle={transferSubtitle(transfer, counted)}
                  badge={<TransferBadge status={transfer.status} />}
                  onOpen={() => {
                    onOpen(transfer);
                  }}
                />
              ))}
            </ListCard>
          </section>
        ))
      )}
    </>
  );
}
