/**
 * Chiffrage **indicatif** de l'arrivage pendant la saisie (étapes 3 et 4) : coût au mètre d'un
 * lot (prix du lot / mètres reçus), coûts répartis au prorata de la valeur des lots (même règle
 * que le serveur : `features/purchasing/costing.ts`, `allocateFees`), coût au mètre coûts
 * compris. Après l'enregistrement, seuls les chiffres de la réponse comptent (le serveur est juge).
 */
import { allocateFees } from "../../../features/purchasing/costing";
import { arrivalLineComplete, lineTenths, type ArrivalLine } from "./arrivalDraft";

export interface CostedArrivalLine {
  key: string;
  name: string;
  /** Prix du lot. */
  value: number;
  tenths: number;
  /** Coût au mètre du lot seul (arrondi au franc, demi vers le haut). */
  costPerMeter: number;
  feeShare: number;
  /** Coût au mètre, coûts compris ; `null` si les coûts ne se répartissent pas (lots à 0). */
  finalPerMeter: number | null;
}

export interface ArrivalCosting {
  lines: CostedArrivalLine[];
  merchandise: number;
  fees: number;
  total: number;
  /** Mètres reçus en tout, en dixièmes. */
  tenths: number;
}

/** `amount` francs pour `tenths` dixièmes de mètre → francs par mètre, demi vers le haut. */
export function perMeter(amount: number, tenths: number): number {
  if (tenths <= 0) throw new Error("perMeter : aucune longueur reçue");
  if (!Number.isSafeInteger(amount) || amount < 0) throw new Error("perMeter : montant invalide");
  return Math.floor((2 * amount * 10 + tenths) / (2 * tenths));
}

/** Lignes complètes (quantité lisible, prix du lot) : les autres n'entrent pas dans le chiffrage. */
export function readyLines(lines: readonly ArrivalLine[]): ArrivalLine[] {
  return lines.filter((line) => arrivalLineComplete(line) && lineTenths(line) !== null);
}

export function arrivalCosting(lines: readonly ArrivalLine[], fees: number): ArrivalCosting {
  const ready = readyLines(lines);
  const values = ready.map((line) => line.lotPrice ?? 0);
  const shares = allocateFees(values, fees);
  const costed = ready.map((line, index) => {
    const tenths = lineTenths(line);
    const value = values[index] ?? 0;
    if (tenths === null || tenths <= 0) {
      throw new Error(`Longueur illisible pour « ${line.article.name} » (contrôle sauté ?)`);
    }
    const feeShare = shares?.[index] ?? 0;
    return {
      key: line.key,
      name: line.article.name,
      value,
      tenths,
      costPerMeter: perMeter(value, tenths),
      feeShare,
      finalPerMeter: shares === null ? null : perMeter(value + feeShare, tenths),
    };
  });
  const merchandise = values.reduce((a, b) => a + b, 0);
  return {
    lines: costed,
    merchandise,
    fees,
    total: merchandise + fees,
    tenths: costed.reduce((sum, line) => sum + line.tenths, 0),
  };
}
