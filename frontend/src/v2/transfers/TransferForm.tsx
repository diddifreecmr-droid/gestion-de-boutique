import { useState } from "react";
import { Check, Plus } from "lucide-react";
import type { Role } from "../../core/auth/me";
import { stockRole } from "../../features/stock/stockRoles";
import type { StockLine } from "../../features/stock/stockView";
import { Button, ChoiceChips, EmptyState, TextField } from "../../shared/ui";
import { HomePending } from "../home/HomePending";
import { atPlace, ALL_PLACES, placeChoices } from "../stock/stockPlaces";
import { useStockMatrix } from "../stock/useStockMatrix";
import { V2TopBar } from "../ui/V2TopBar";
import { ModelPickerDialog } from "./ModelPickerDialog";
import type { Transfer } from "./transferDeps";
import { EMPTY_DRAFT, lineProblem, type DraftLine, type TransferDraft } from "./transferLines";
import { TransferLineCard } from "./TransferLineCard";
import { TransferSummary } from "./TransferSummary";
import * as T from "./transferText";
import { useTransferSubmit } from "./useTransferSubmit";

export interface TransferFormProps {
  shopId: string;
  role: Role;
  onBack: () => void;
  onCreated: (transfer: Transfer) => void;
}

/**
 * « Nouveau déplacement » (deplacements.md § 1 ; Figma « 1. Créer » à « 1 quater ») : De, Vers
 * (différent), modèles et nombres (stock du départ montré, pas plus), note facultative, puis
 * « Valider le déplacement ». Le stock est lu par la matrice (`GET /stock`).
 */
export function TransferForm({ shopId, role, onBack, onCreated }: TransferFormProps) {
  const stock = useStockMatrix(shopId, stockRole(role));
  return (
    <>
      <V2TopBar title={T.NEW_TRANSFER} onBack={onBack} />
      {stock.load.status !== "ready" ? (
        <HomePending
          load={stock.load}
          retry={stock.retry}
          label={T.STOCK_LOADING}
          offlineMessage={T.STOCK_OFFLINE}
          failedMessage={T.STOCK_FAILED}
        />
      ) : stock.load.value.length === 0 ? (
        <EmptyState message="Aucun modèle au stock : rien à déplacer." />
      ) : (
        <DraftForm lines={stock.load.value} shopId={shopId} onCreated={onCreated} />
      )}
    </>
  );
}

interface DraftFormProps {
  lines: readonly StockLine[];
  shopId: string;
  onCreated: (transfer: Transfer) => void;
}

function DraftForm({ lines, shopId, onCreated }: DraftFormProps) {
  const [draft, setDraft] = useState<TransferDraft>(EMPTY_DRAFT);
  const [picking, setPicking] = useState(false);
  const [tried, setTried] = useState(false);
  const send = useTransferSubmit(shopId, onCreated);
  const places = placeChoices(lines).filter((choice) => choice.value !== ALL_PLACES);
  const nameOf = (id: string | null) => places.find((p) => p.value === id)?.label ?? "";
  const stockAt = (articleId: string): number => {
    const line = lines.find((candidate) => candidate.articleId === articleId);
    if (line === undefined || draft.from === null) return 0;
    return Number(atPlace(line, draft.from).total);
  };
  const fromName = nameOf(draft.from);
  const problems = draft.lines.map((line) => lineProblem(line, stockAt(line.articleId), fromName));
  const update = (change: Partial<TransferDraft>) => {
    setDraft((current) => ({ ...current, ...change }));
  };
  const setLine = (articleId: string, change: Partial<DraftLine>) => {
    update({
      lines: draft.lines.map((line) =>
        line.articleId === articleId ? { ...line, ...change } : line,
      ),
    });
  };
  const ready = draft.from !== null && draft.to !== null && draft.lines.length > 0;
  const validate = () => {
    setTried(true);
    if (ready && problems.every((problem) => problem === null)) void send.submit(draft);
  };
  return (
    <>
      <ChoiceChips
        label={T.FROM_LABEL}
        compact
        options={places}
        value={draft.from}
        onChange={(from) => {
          update({ from, to: draft.to === from ? null : draft.to });
        }}
      />
      <ChoiceChips
        label={T.TO_LABEL}
        compact
        options={places.filter((place) => place.value !== draft.from)}
        value={draft.to}
        onChange={(to) => {
          update({ to });
        }}
      />
      {draft.lines.map((line, index) => (
        <TransferLineCard
          key={line.articleId}
          line={line}
          stock={stockAt(line.articleId)}
          fromName={fromName}
          error={tried ? (problems[index] ?? null) : null}
          onCount={(count) => {
            setLine(line.articleId, { count });
          }}
          onRemove={() => {
            update({ lines: draft.lines.filter((l) => l.articleId !== line.articleId) });
          }}
        />
      ))}
      <Button
        variant="secondary"
        fullWidth
        icon={Plus}
        {...(draft.from === null ? { disabledReason: T.PICK_FROM_FIRST } : {})}
        onClick={() => {
          setPicking(true);
        }}
      >
        {T.ADD_MODEL}
      </Button>
      <TextField
        label={T.NOTE_LABEL}
        placeholder={T.NOTE_HINT}
        maxLength={500}
        value={draft.note}
        onChange={(event) => {
          update({ note: event.target.value });
        }}
      />
      <TransferSummary draft={draft} fromName={fromName} toName={nameOf(draft.to)} />
      {send.message !== null && (
        <p role="alert" className="m-0 rounded-lg bg-danger-soft p-4 text-body text-danger-text">
          {send.message}
        </p>
      )}
      <Button
        size="lg"
        fullWidth
        icon={Check}
        {...(ready ? {} : { disabledReason: T.DRAFT_INCOMPLETE })}
        loading={send.submitting}
        onClick={validate}
      >
        {T.VALIDATE_TRANSFER}
      </Button>
      {picking && draft.from !== null && (
        <ModelPickerDialog
          lines={lines}
          fromId={draft.from}
          fromName={fromName}
          excluded={draft.lines.map((line) => line.articleId)}
          onPick={(picked) => {
            update({
              lines: [
                ...draft.lines,
                { articleId: picked.articleId, name: picked.name, count: "1" },
              ],
            });
            setPicking(false);
          }}
          onClose={() => {
            setPicking(false);
          }}
        />
      )}
    </>
  );
}
