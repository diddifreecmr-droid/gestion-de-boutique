import { useState } from "react";
import { ApiError, NetworkError } from "../../core/api/errors";
import { uuidV7 } from "../../core/api/uuidv7";
import { asError } from "../../features/sales/asError";
import { useTransferDeps, type Transfer } from "./transferDeps";
import { countOf, type TransferDraft } from "./transferLines";
import { OFFLINE_SAVE, SEND_FAILED } from "./transferText";

/**
 * Envoi d'un nouveau déplacement (`POST /transfers`, identifiant généré : un double appui ne
 * crée pas deux déplacements). Refus du serveur (stock dépassé entre-temps…) → son message ;
 * coupure → « Connexion nécessaire ». La saisie n'est jamais effacée.
 */
export function useTransferSubmit(shopId: string, onCreated: (transfer: Transfer) => void) {
  const { create } = useTransferDeps();
  const [id] = useState(() => uuidV7());
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [fatal, setFatal] = useState<unknown>(null);
  if (fatal !== null) throw asError(fatal);

  const submit = async (draft: TransferDraft) => {
    if (submitting) return;
    const { from, to } = draft;
    if (from === null || to === null) throw new Error("useTransferSubmit : lieux non choisis");
    setMessage(null);
    setSubmitting(true);
    try {
      const lines = draft.lines.map((line) => {
        const count = countOf(line.count);
        if (count === null) throw new Error(`useTransferSubmit : nombre invalide (${line.name})`);
        return { article_id: line.articleId, quantity: String(count) };
      });
      const note = draft.note.trim();
      onCreated(
        await create(shopId, {
          id,
          from_location_id: from,
          to_location_id: to,
          lines,
          note: note === "" ? null : note,
        }),
      );
    } catch (error) {
      if (error instanceof NetworkError) setMessage(OFFLINE_SAVE);
      else if (error instanceof ApiError) setMessage(`${SEND_FAILED} : ${error.message}`);
      else setFatal(error);
    } finally {
      setSubmitting(false);
    }
  };
  return { submit, submitting, message };
}
