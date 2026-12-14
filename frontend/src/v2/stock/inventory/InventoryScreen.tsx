import { useMemo, useState } from "react";
import { Check, TriangleAlert } from "lucide-react";
import type { StockGateway } from "../../../core/gateways/stockContract";
import type { PieceWords } from "../../../core/profile/pieceWords";
import type { AppServices } from "../../../core/services/createServices";
import type { StockLine } from "../../../features/stock/stockView";
import { ActionBar, Button, ConfirmDialog, SearchField } from "../../../shared/ui";
import { SaleTopBar } from "../../sale/SaleTopBar";
import { useV2Profile } from "../../profile/v2ProfileContext";
import { atPlace } from "../stockPlaces";
import { CountSections } from "./CountSections";
import type { PreviewLine } from "./inventoryApi";
import { changesOf, countRows, initialDrafts, type Drafts } from "./inventoryCounts";
import { InventoryConfirmDialog } from "./InventoryConfirmDialog";
import {
  ABANDON_RESTART,
  changesText,
  CONTINUE_OPEN,
  FIX_COUNTS,
  IN_PROGRESS,
  INVENTORY_TITLE,
  LEAVE_LABEL,
  LEAVE_TEXT,
  LEAVE_TITLE,
  NO_CHANGE,
  validateLabel,
} from "./inventoryText";
import { useInventoryVocab } from "./inventoryVocab";
import { useInventorySession, type Notice } from "./useInventorySession";

export interface InventoryScreenProps {
  shopId: string;
  lines: readonly StockLine[];
  locationId: string;
  gateway: StockGateway;
  services: AppServices;
  words: PieceWords;
  onValidated: (changed: readonly PreviewLine[]) => void;
  onExit: () => void;
}

interface NoticeProps {
  notice: Notice;
  busy: boolean;
  onContinue: (inventoryId: string) => void;
  onAbandon: (inventoryId: string) => void;
}

/** Refus du serveur ou coupure (alerte), ou inventaire déjà ouvert avec ses deux issues. */
function SessionNotice({ notice, busy, onContinue, onAbandon }: NoticeProps) {
  if (notice.kind === "message") {
    return (
      <div role="alert" className="flex items-start gap-3 rounded-lg bg-danger-soft p-4 text-danger-text">
        <TriangleAlert aria-hidden="true" className="size-6 shrink-0" />
        <p className="m-0 text-body">{notice.text}</p>
      </div>
    );
  }
  const id = notice.inventoryId;
  return (
    <div role="alert" className="flex flex-col gap-3 rounded-lg bg-warning-soft p-4 text-warning-text">
      <p className="m-0 text-label font-semibold">{IN_PROGRESS}</p>
      {id !== null && (
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" fullWidth loading={busy} onClick={() => { onAbandon(id); }}>
            {ABANDON_RESTART}
          </Button>
          <Button variant="secondary" fullWidth loading={busy} onClick={() => { onContinue(id); }}>
            {CONTINUE_OPEN}
          </Button>
        </div>
      )}
    </div>
  );
}

/**
 * « Faire l'inventaire » (étape 5, Figma S5) : tous les articles avec leur quantité modifiable,
 * la recherche pour en compter un seul, les lignes modifiées en évidence, puis la barre
 * « Valider l'inventaire (N) » → confirmation (5 bis) → retour à la liste (5 ter).
 */
export function InventoryScreen(props: InventoryScreenProps) {
  const { shopId, lines, locationId, gateway, services, words, onValidated, onExit } = props;
  const vocab = useInventoryVocab();
  const { stockByLocation } = useV2Profile();
  // Motos : on compte la boutique seule, jamais le total des lieux (motos.md « Inventaire »).
  const rows = useMemo(
    () => countRows(stockByLocation ? lines.map((line) => atPlace(line, locationId)) : lines),
    [lines, locationId, stockByLocation],
  );
  const initial = useMemo(() => initialDrafts(rows), [rows]);
  const [drafts, setDrafts] = useState<Drafts>(initial);
  const [query, setQuery] = useState("");
  const [leaving, setLeaving] = useState(false);
  const { changed, invalid } = changesOf(rows, drafts);
  const session = useInventorySession({ shopId, gateway, services, locationId, onValidated });
  const { stage } = session;
  const busy = stage.kind === "busy" || (stage.kind === "confirm" && stage.busy);
  const reason = invalid ? FIX_COUNTS : changed.length === 0 ? NO_CHANGE : undefined;
  const rollLengthOf = (articleId: string) =>
    rows.find((row) => row.line.articleId === articleId)?.rollLength ?? null;

  return (
    <>
      <SaleTopBar
        title={INVENTORY_TITLE}
        onBack={() => {
          if (changed.length > 0) setLeaving(true);
          else onExit();
        }}
      />
      <p className="m-0 text-body text-text-muted">{vocab.intro}</p>
      <SearchField
        label={vocab.searchLabel}
        placeholder="Nom ou référence"
        value={query}
        onChange={setQuery}
      />
      {session.notice !== null && (
        <SessionNotice
          notice={session.notice}
          busy={busy}
          onContinue={session.continueOpen}
          onAbandon={session.abandonOpen}
        />
      )}
      <CountSections
        rows={rows}
        drafts={drafts}
        initial={initial}
        words={words}
        query={query}
        onChange={(articleId, draft) => {
          setDrafts((current) => ({ ...current, [articleId]: draft }));
        }}
      />
      <div className="sticky bottom-0 z-20 -mx-4">
        <ActionBar
          fixed={false}
          summary={
            <p className="m-0 flex flex-col">
              <span className="text-label font-semibold">{INVENTORY_TITLE}</span>
              <span className="text-body text-text-muted">{changesText(changed.length)}</span>
            </p>
          }
        >
          <Button
            size="lg"
            fullWidth
            icon={Check}
            loading={busy}
            {...(reason === undefined ? {} : { disabledReason: reason })}
            onClick={() => {
              session.validate(changed);
            }}
          >
            {validateLabel(changed.length)}
          </Button>
        </ActionBar>
      </div>
      {stage.kind === "confirm" && (
        <InventoryConfirmDialog
          preview={stage.preview}
          rollLengthOf={rollLengthOf}
          words={words}
          busy={stage.busy}
          onConfirm={session.confirm}
          onCancel={session.dismiss}
        />
      )}
      <ConfirmDialog
        open={leaving}
        title={LEAVE_TITLE}
        confirmLabel={LEAVE_LABEL}
        onConfirm={onExit}
        onCancel={() => {
          setLeaving(false);
        }}
      >
        {LEAVE_TEXT}
      </ConfirmDialog>
    </>
  );
}
