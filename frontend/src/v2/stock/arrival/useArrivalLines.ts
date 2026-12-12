import { useState } from "react";
import {
  arrivalLineComplete,
  newArrivalDraft,
  newArrivalLine,
  type ArrivalArticle,
  type ArrivalDraft,
  type ArrivalLine,
} from "./arrivalDraft";

/**
 * Brouillon de l'arrivage et ses cartes (étape 3) : le tissu ajouté s'ouvre **en tête**, une
 * seule carte ouverte à la fois ; une carte complète se replie, incomplète elle montre ses
 * manques (`lineErrors`) et reste ouverte.
 */
export function useArrivalLines(today: string) {
  const [draft, setDraft] = useState<ArrivalDraft>(() => newArrivalDraft(today));
  const [lineErrors, setLineErrors] = useState(false);
  const patch = (changes: Partial<ArrivalDraft>) => {
    setDraft((current) => ({ ...current, ...changes }));
  };
  const open = draft.lines.find((line) => line.key === draft.openKey);

  /** La carte ouverte se replie si elle est complète ; sinon ses manques s'affichent. */
  const settleOpen = (): boolean => {
    if (open === undefined) return true;
    if (!arrivalLineComplete(open)) {
      setLineErrors(true);
      return false;
    }
    patch({ openKey: null });
    return true;
  };
  const add = (article: ArrivalArticle) => {
    const line = newArrivalLine(article);
    setLineErrors(false);
    patch({ lines: [line, ...draft.lines], openKey: line.key });
  };
  const changeLine = (next: ArrivalLine) => {
    patch({ lines: draft.lines.map((line) => (line.key === next.key ? next : line)) });
  };
  const openLine = (key: string) => {
    if (!settleOpen()) return;
    setLineErrors(false);
    patch({ openKey: key });
  };
  const removeLine = (key: string) => {
    patch({ lines: draft.lines.filter((line) => line.key !== key), openKey: null });
  };

  return {
    draft,
    setDraft,
    patch,
    open,
    lineErrors,
    settleOpen,
    add,
    changeLine,
    openLine,
    removeLine,
  };
}
