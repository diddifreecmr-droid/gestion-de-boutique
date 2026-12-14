import { useId } from "react";
import type { PieceWords } from "../../../core/profile/pieceWords";
import { changeOf, type CountDraft, type CountRow as Row } from "./inventoryCounts";
import { gapText, ROLLS_UNIT, stockText } from "./inventoryText";
import { useInventoryVocab } from "./inventoryVocab";

interface CountInputProps {
  /** Nom accessible (« Djampar — Rouge : mètres »). */
  label: string;
  unit: string;
  value: string;
  /** Différent de la valeur initiale : cadre primary (Figma S5). */
  edited: boolean;
  invalid: boolean;
  errorId: string;
  inputMode: "numeric" | "decimal";
  wide: boolean;
  onChange: (value: string) => void;
}

/** Petit champ « 5 roul. » / « 12 m » : la saisie à gauche, l'unité fixe à droite. */
function CountInput(props: CountInputProps) {
  const { label, unit, value, edited, invalid, errorId, inputMode, wide, onChange } = props;
  const frame = invalid
    ? "border-2 border-danger bg-surface"
    : edited
      ? "border-2 border-primary bg-primary-soft"
      : "border border-border-strong bg-surface";
  return (
    <div
      className={
        `flex h-12 shrink-0 items-center gap-1 rounded-sm px-2.5 ${wide ? "w-22" : "w-19"} ` +
        `${frame} focus-within:border-2 focus-within:border-primary`
      }
    >
      <input
        type="text"
        inputMode={inputMode}
        autoComplete="off"
        aria-label={label}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={invalid ? errorId : undefined}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        className="min-w-0 flex-1 bg-transparent text-lead text-text outline-hidden"
      />
      <span aria-hidden="true" className="shrink-0 text-label font-medium text-text-muted">
        {unit}
      </span>
    </div>
  );
}

export interface CountRowProps {
  row: Row;
  /** Texte de la ligne : la couleur sous son tissu, le nom entier hors nomenclature. */
  title: string;
  draft: CountDraft;
  initial: CountDraft;
  words: PieceWords;
  onChange: (draft: CountDraft) => void;
}

/**
 * Une ligne comptée (Figma S5) : nom, « Stock : … », puis les champs rouleaux et mètres
 * pré-remplis. Modifiée : fond primary-soft et « Écart : ±X m » ; illisible : l'erreur sous
 * le nom, reliée au champ.
 */
export function CountRow({ row, title, draft, initial, words, onChange }: CountRowProps) {
  const errorId = useId();
  const vocab = useInventoryVocab();
  const change = changeOf(row, draft);
  const invalid = change.kind === "invalid";
  const { name, unit } = row.line;
  return (
    <li
      className={`flex items-center gap-3 px-4 py-3 ${change.kind === "changed" ? "bg-primary-soft" : ""}`}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-lead text-text">{title}</span>
        <span className="text-body text-text-muted">
          {stockText(row.theoretical, row.rollLength, unit, words)}
        </span>
        {change.kind === "changed" && (
          <span className="text-label font-semibold text-credit-text">
            {gapText(change.gap, unit)}
          </span>
        )}
        {change.kind === "invalid" && (
          <span id={errorId} role="alert" className="text-label font-semibold text-danger-text">
            {change.error}
          </span>
        )}
      </div>
      {row.rollLength !== null && (
        <CountInput
          label={`${name} : ${words.many}`}
          unit={ROLLS_UNIT}
          value={draft.rolls}
          edited={draft.rolls !== initial.rolls}
          invalid={invalid}
          errorId={errorId}
          inputMode="numeric"
          wide
          onChange={(rolls) => {
            onChange({ ...draft, rolls });
          }}
        />
      )}
      <CountInput
        label={vocab.countLabel(name)}
        unit={vocab.countUnit}
        value={draft.metres}
        edited={draft.metres !== initial.metres}
        invalid={invalid}
        errorId={errorId}
        inputMode={unit === "METER" ? "decimal" : "numeric"}
        wide={unit !== "METER"}
        onChange={(metres) => {
          onChange({ ...draft, metres });
        }}
      />
    </li>
  );
}
