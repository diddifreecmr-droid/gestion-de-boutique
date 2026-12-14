/**
 * Couleur et châssis d'une moto vendue (Motos v2, docs/parcours/motos.md « Ventes ») : la ligne
 * de la liste, la fiche de la vente et le reçu les montrent, « Châssis non saisi » sinon.
 */
import type { SaleLineResult, SaleResult, SoldDetail } from "../../core/gateways/salesContract";
import { CHASSIS_NOT_ENTERED } from "../../features/sales/receipt/chassisNotice";

/** « Rouge · Châssis MD625KF51 », « Rouge · Châssis non saisi », « Châssis non saisi ». */
export function vehicleDetailText(detail: SoldDetail): string {
  const chassis = (detail.chassis_number ?? "").trim();
  const chassisText = chassis === "" ? CHASSIS_NOT_ENTERED : `Châssis ${chassis}`;
  const color = (detail.color ?? "").trim();
  return color === "" ? chassisText : `${color} · ${chassisText}`;
}

/** Une entrée par moto de la ligne ; une ligne sans détail compte une moto sans châssis. */
export function vehicleLineTexts(line: SaleLineResult): string[] {
  if (line.details.length === 0) return [CHASSIS_NOT_ENTERED];
  return line.details.map(vehicleDetailText);
}

/** Liste des ventes : « Haojue HJ125 · Rouge · Châssis non saisi, TVS Star · Noir · … ». */
export function vehicleSummary(lines: SaleResult["lines"]): string {
  if (lines.length === 0) throw new Error("Vente sans ligne : résumé impossible");
  return lines
    .map((line) => `${line.article_name} · ${vehicleLineTexts(line).join(" ; ")}`)
    .join(", ");
}
