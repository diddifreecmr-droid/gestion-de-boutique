import { Check, KeyRound } from "lucide-react";
import { Button } from "../../shared/ui";
import { requireText } from "../../shared/ui/controlClasses";
import { CODE_NOTED, CODE_ONCE, TEMPORARY_CODE } from "./settingsText";

export interface TemporaryCodeProps {
  /** « Compte créé : Brice », « Nouveau code pour Issa ». */
  title: string;
  /** « Il se connecte avec 6 77 88 99 00 et le code provisoire… ». */
  detail: string;
  /** Code provisoire renvoyé **une seule fois** par le serveur (jamais mis en cache). */
  pin: string;
  onDone: () => void;
}

/**
 * Code provisoire d'un vendeur (P8 bis, « Nouveau code ») : affiché une seule fois, à donner
 * de vive voix ; « J'ai noté le code » le fait disparaître. Annoncé poliment.
 */
export function TemporaryCode({ title, detail, pin, onDone }: TemporaryCodeProps) {
  requireText("TemporaryCode", "pin", pin);
  return (
    <section
      aria-labelledby="v2-temporary-code"
      aria-live="polite"
      className="flex flex-col gap-3 rounded-lg bg-success-soft p-4 shadow-card"
    >
      <h2
        id="v2-temporary-code"
        className="m-0 flex items-center gap-2 text-title-sm font-semibold text-success-text"
      >
        <KeyRound aria-hidden="true" className="size-6 shrink-0" />
        {title}
      </h2>
      <p className="m-0 text-body text-text">{detail}</p>
      <p className="m-0 flex flex-col gap-1">
        <span className="text-body text-text-muted">{TEMPORARY_CODE}</span>
        <span className="font-mono text-amount font-bold tracking-widest text-text">{pin}</span>
        <span className="text-body text-text-muted">{CODE_ONCE}</span>
      </p>
      <Button variant="secondary" icon={Check} fullWidth onClick={onDone}>
        {CODE_NOTED}
      </Button>
    </section>
  );
}
