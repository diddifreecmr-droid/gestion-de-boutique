import type { ShopMember } from "../../core/gateways/shopAdminContract";

/** Vendeurs de la boutique, hors soi-même : actifs d'un côté, accès retirés de l'autre. */
export function splitSellers(members: ShopMember[], selfId: string) {
  const sellers = members.filter((m) => m.role === "seller" && m.user_id !== selfId);
  return {
    active: sellers.filter((m) => m.active),
    removed: sellers.filter((m) => !m.active),
  };
}
