import type { ShopAccess } from "../../core/gateways/platformContract";
import { formatDate, formatTime } from "../../shared/format";

/**
 * Accès à la boutique : délégation du propriétaire (24 h), qu'il est **seul** à pouvoir accorder
 * (CDC § 4.1). Les droits d'offre sont cachés (PlanRights.tsx, version complète du 2026-12-16).
 */
export function ShopRights({ access }: { access: ShopAccess }) {
  const until = access.admin_access_until;
  return (
    <>
      <h2 className="m-0 text-title-sm font-bold text-text">Accès à la boutique</h2>
      <p className="m-0 text-body text-text">
        {until === null
          ? "Aucun accès en cours. Seul le propriétaire peut vous ouvrir sa boutique, en consultation et pour 24 h, depuis ses réglages."
          : `Le propriétaire vous a ouvert sa boutique en consultation jusqu'au ${formatDate(until)} à ${formatTime(until)}. Chaque consultation est inscrite dans son journal.`}
      </p>
    </>
  );
}
