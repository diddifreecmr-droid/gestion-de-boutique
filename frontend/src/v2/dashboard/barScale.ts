/** Hauteur des barres « Ventes des 7 derniers jours » (T0), en pas de 5 % (design-system § 9.2). */

/**
 * Hauteurs écrites en entier pour que Tailwind les génère (aucune valeur arbitraire ni
 * `style=`), comme les largeurs de `features/expenses/barWidth`.
 */
const HEIGHTS = [
  "h-0",
  "h-1/20",
  "h-2/20",
  "h-3/20",
  "h-4/20",
  "h-5/20",
  "h-6/20",
  "h-7/20",
  "h-8/20",
  "h-9/20",
  "h-10/20",
  "h-11/20",
  "h-12/20",
  "h-13/20",
  "h-14/20",
  "h-15/20",
  "h-16/20",
  "h-17/20",
  "h-18/20",
  "h-19/20",
  "h-full",
] as const;

/** Classe de hauteur d'une barre ; une valeur non nulle se voit toujours (au moins 5 %). */
export function barHeight(value: number, max: number): string {
  if (value < 0 || max < 0 || value > max) {
    throw new Error(`barHeight : valeur ${String(value)} incohérente avec ${String(max)}`);
  }
  if (max === 0) return HEIGHTS[0];
  const steps = Math.max(value > 0 ? 1 : 0, Math.round((value / max) * 20));
  const height = HEIGHTS[steps];
  if (height === undefined) throw new Error(`barHeight : pas ${String(steps)} hors échelle`);
  return height;
}
