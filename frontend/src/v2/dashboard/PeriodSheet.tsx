import { useId, useRef, useState } from "react";
import { Check, ChevronDown, X } from "lucide-react";
import { resolveChoice } from "../../features/dashboard/periods";
import { Button, IconButton, TextField } from "../../shared/ui";
import { FOCUS_OUTLINE, PRESS_TRANSITION } from "../../shared/ui/controlClasses";
import { useFocusTrap } from "../../shared/ui/useFocusTrap";
import {
  choiceLabel,
  PERIOD_KEYS,
  PERIOD_NAMES,
  type PeriodChoice,
  type PeriodKey,
} from "./dashboardNav";
import {
  PERIOD_APPLY,
  PERIOD_CLOSE,
  PERIOD_FROM,
  PERIOD_LABEL,
  PERIOD_SHEET_TITLE,
  PERIOD_TO,
} from "./dashboardText";

/** Bouton « Période : Aujourd'hui » (T0, D0) : ouvre la fenêtre T1. */
export function PeriodButton({ choice, onOpen }: { choice: PeriodChoice; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-haspopup="dialog"
      className={
        "flex min-h-(--control-md) w-full items-center justify-center gap-2 rounded-md border " +
        "border-primary bg-surface px-4 text-label font-semibold text-primary hover:bg-primary-soft " +
        `lg:w-auto lg:min-w-70 ${PRESS_TRANSITION} ${FOCUS_OUTLINE}`
      }
    >
      <ChevronDown aria-hidden="true" className="size-6 shrink-0" />
      <span>{`${PERIOD_LABEL} : ${choiceLabel(choice)}`}</span>
    </button>
  );
}

function rowClasses(active: boolean): string {
  const state = active
    ? "border-primary bg-primary-soft ring-1 ring-inset ring-primary"
    : "border-border-strong bg-surface hover:bg-primary-soft";
  return (
    "flex min-h-(--control-lg) w-full items-center gap-3 rounded-md border px-4 text-left " +
    `text-label font-semibold text-text ${PRESS_TRANSITION} ${FOCUS_OUTLINE} ${state}`
  );
}

export interface PeriodSheetProps {
  choice: PeriodChoice;
  /** Jour métier : borne haute des dates précises. */
  today: string;
  onChoose: (choice: PeriodChoice) => void;
  onClose: () => void;
}

/**
 * Fenêtre « Période » (T1) : feuille du bas sur téléphone, centrée dès 600 px. Aujourd'hui,
 * Hier, 7 derniers jours, Ce mois s'appliquent d'un appui ; « Choisir des dates » montre
 * « Du » et « Au », appliqués par « Voir cette période » une fois valables.
 */
export function PeriodSheet({ choice, today, onChoose, onClose }: PeriodSheetProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<PeriodKey>(choice.key);
  const [from, setFrom] = useState(choice.key === "custom" ? choice.from : today);
  const [to, setTo] = useState(choice.key === "custom" ? choice.to : today);
  const [problem, setProblem] = useState<string | undefined>(undefined);
  const onKeyDown = useFocusTrap(panelRef, true, onClose);

  const pick = (key: PeriodKey) => {
    setSelected(key);
    if (key !== "custom") onChoose({ key, from: "", to: "" });
  };
  const apply = () => {
    const resolved = resolveChoice({ kind: "custom", from, to }, today);
    if ("problem" in resolved) {
      setProblem(resolved.problem);
      return;
    }
    onChoose({ key: "custom", from, to });
  };

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-text/50 sm:items-center sm:p-4">
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className="safe-bottom-4 flex w-full max-w-150 flex-col gap-4 rounded-t-lg bg-surface px-4 pt-4 shadow-sheet sm:rounded-lg"
      >
        <div className="flex items-center gap-2">
          <h2 id={titleId} className="m-0 min-w-0 flex-1 text-title-sm font-semibold text-text">
            {PERIOD_SHEET_TITLE}
          </h2>
          <IconButton label={PERIOD_CLOSE} icon={X} onClick={onClose} />
        </div>
        <div role="radiogroup" aria-labelledby={titleId} className="flex flex-col gap-2">
          {PERIOD_KEYS.map((key) => {
            const active = key === selected;
            return (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => {
                  pick(key);
                }}
                className={rowClasses(active)}
              >
                {active && <Check aria-hidden="true" className="size-6 shrink-0 text-primary" />}
                <span>{PERIOD_NAMES[key]}</span>
              </button>
            );
          })}
        </div>
        {selected === "custom" && (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4">
              <TextField
                label={PERIOD_FROM}
                type="date"
                max={today}
                value={from}
                onChange={(event) => {
                  setFrom(event.target.value);
                  setProblem(undefined);
                }}
              />
              <TextField
                label={PERIOD_TO}
                type="date"
                max={today}
                value={to}
                error={problem}
                onChange={(event) => {
                  setTo(event.target.value);
                  setProblem(undefined);
                }}
              />
            </div>
            <Button fullWidth onClick={apply}>
              {PERIOD_APPLY}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
