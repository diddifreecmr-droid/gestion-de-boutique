import type { RouteObject } from "react-router";
import { V2_SEGMENTS } from "../shell/v2Paths";
import { TransfersOnly } from "../transfers/TransfersOnly";
import { TransfersPage } from "../transfers/TransfersPage";
import { ExpensesPage } from "./ExpensesPage";
import { MoreTiles } from "./MoreTiles";
import { OwnerOnly } from "./OwnerOnly";
import { SellersPage } from "./SellersPage";
import { SettingsPage } from "./SettingsPage";
import { ShopPage } from "./ShopPage";
import { SuppliersPage } from "./SuppliersPage";
import { V2AccountPage } from "./V2AccountPage";

/** Segment relatif à « plus/ » d'un écran de l'onglet (fail-fast si l'adresse n'y est pas). */
function under(segment: string): string {
  const prefix = `${V2_SEGMENTS.more}/`;
  if (!segment.startsWith(prefix)) {
    throw new Error(`moreRoutes : « ${segment} » n'est pas sous « ${prefix} »`);
  }
  return segment.slice(prefix.length);
}

/**
 * Écrans de l'onglet Plus (docs/parcours/plus.md), enfants de `V2MorePage` : les tuiles,
 * puis — gérant seulement — fournisseurs, dépenses, réglages (boutique, vendeurs) ; « Mon
 * compte » pour tous ; déplacements (Motos) au gérant et au comptable. Clients, Journal et Import n'ont pas d'adresse ici (masqués, T20).
 */
export const moreRoutes: RouteObject[] = [
  { index: true, element: <MoreTiles /> },
  {
    path: under(V2_SEGMENTS.moreSuppliers),
    element: (
      <OwnerOnly>
        <SuppliersPage />
      </OwnerOnly>
    ),
  },
  {
    path: under(V2_SEGMENTS.moreExpenses),
    element: (
      <OwnerOnly>
        <ExpensesPage />
      </OwnerOnly>
    ),
  },
  {
    path: under(V2_SEGMENTS.moreSettings),
    element: (
      <OwnerOnly>
        <SettingsPage />
      </OwnerOnly>
    ),
  },
  {
    path: under(V2_SEGMENTS.moreShop),
    element: (
      <OwnerOnly>
        <ShopPage />
      </OwnerOnly>
    ),
  },
  {
    path: under(V2_SEGMENTS.moreSellers),
    element: (
      <OwnerOnly>
        <SellersPage />
      </OwnerOnly>
    ),
  },
  {
    path: under(V2_SEGMENTS.moreTransfers),
    element: (
      <TransfersOnly>
        <TransfersPage />
      </TransfersOnly>
    ),
  },
  { path: under(V2_SEGMENTS.account), element: <V2AccountPage /> },
];
