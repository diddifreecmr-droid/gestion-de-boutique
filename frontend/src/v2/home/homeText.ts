/** Textes de l'accueil v2 (docs/parcours/accueil.md) : date, lignes de vente, attention. */
import type { Dashboard } from "../../core/gateways/reportingContract";
import type { SaleResult } from "../../core/gateways/salesContract";
import { count } from "../../features/dashboard/homeText";
import { BUSINESS_TIME_ZONE, formatTime } from "../../shared/format";
import { amountText } from "../profile/amounts";
import type { Noun } from "../profile/v2Profile";

const DAY_FORMAT = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: BUSINESS_TIME_ZONE,
});

/** « Jeudi 10 décembre » : jour de la boutique (fuseau de Douala), majuscule initiale. */
export function greetingDate(now: Date): string {
  if (Number.isNaN(now.getTime())) throw new Error("greetingDate : date invalide");
  const text = DAY_FORMAT.format(now);
  return text.charAt(0).toLocaleUpperCase("fr-FR") + text.slice(1);
}

/** « V-000141 · 16 h 05 ». */
export function saleTitle(number: string, soldAt: string): string {
  return `${number} · ${formatTime(soldAt)}`;
}

/** « Wax Fleur de mariage 3 m, Bazin riche 2 m » : les articles vendus et leur quantité. */
export function linesSummary(lines: SaleResult["lines"]): string {
  if (lines.length === 0) throw new Error("Vente sans ligne : résumé impossible");
  return lines
    .map((line) => `${line.article_name} ${amountText(line.stock_quantity, line.stock_unit)}`)
    .join(", ");
}

/** « 4 ventes », « Aucune vente » ; gérant : « 10 ventes · toute la boutique ». */
export function salesDetail(sales: number, wholeShop: boolean): string {
  const text = count(sales, "vente", "ventes", "Aucune vente");
  return wholeShop ? `${text} · toute la boutique` : text;
}

/**
 * Sous-titre de la ligne « Tableau de bord » : ce qui demande attention aujourd'hui.
 * TODO (tâche B3) : « N ventes annulées aujourd'hui » dès que le serveur compte les
 * annulations du jour ; en attendant, les alertes déjà servies par `GET /dashboard`.
 */
export function attentionText(dashboard: Dashboard): string {
  const errors = dashboard.alerts.error_reports;
  if (errors > 0) return count(errors, "erreur signalée à traiter", "erreurs signalées à traiter");
  const low = dashboard.stock.low_stock;
  if (low > 0) return count(low, "article sous le seuil", "articles sous le seuil");
  return "Rien à signaler aujourd'hui";
}

/** Tuile « Ruptures » : « 2 tissus » (« 2 articles » en Prêt-à-porter), « Aucune ». */
export function rupturesText(outOfStock: number, item: Noun): string {
  return count(outOfStock, item.one, item.many, "Aucune");
}
