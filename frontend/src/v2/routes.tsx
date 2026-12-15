import type { RouteObject } from "react-router";
import type { AppProfileDefinition } from "../../config/app-profile";
import { configuredAppProfile } from "../core/app/appProfile";
import { V2CreditPage } from "./credit/V2CreditPage";
import { V2DashboardPage } from "./dashboard/V2DashboardPage";
import { V2HomePage } from "./home/V2HomePage";
import { moreRoutes } from "./more/moreRoutes";
import { V2MorePage } from "./more/V2MorePage";
import { V2NewSalePage } from "./sale/V2NewSalePage";
import { V2SalesPage } from "./sales/V2SalesPage";
import { V2NewArticlePage } from "./stock/V2NewArticlePage";
import { V2StockArrivalPage } from "./stock/V2StockArrivalPage";
import { V2StockInventoryPage } from "./stock/V2StockInventoryPage";
import { V2StockPage } from "./stock/V2StockPage";
import { V2Shell } from "./shell/V2Shell";
import { V2_ROOT, V2_SEGMENTS } from "./shell/v2Paths";
import { v2ProfileOf } from "./profile/v2Profile";
import { V2Entry, V2_ENTRY_PATH, V2ShopPicker, V2_SHOP_PICKER_PATH } from "./shell/V2Entry";

/**
 * Routes de l'interface v2 (à placer sous `RequireSession`), à côté de la v1 (jamais à sa
 * place). Servies aux builds des profils v2 (textile, prêt-à-porter, motos) et en mode générique
 * (dev, tests) ; un build d'un profil que la v2 ne sait pas ouvrir n'en reçoit aucune.
 */
export function v2RoutesFor(appProfile: AppProfileDefinition | null): RouteObject[] {
  if (appProfile !== null && v2ProfileOf(appProfile.code) === null) return [];
  return [
    { path: V2_ENTRY_PATH, element: <V2Entry /> },
    { path: V2_SHOP_PICKER_PATH, element: <V2ShopPicker /> },
    {
      path: V2_ROOT,
      element: <V2Shell />,
      children: [
        { index: true, element: <V2HomePage /> },
        { path: V2_SEGMENTS.sales, element: <V2SalesPage /> },
        { path: V2_SEGMENTS.newSale, element: <V2NewSalePage /> },
        { path: V2_SEGMENTS.stock, element: <V2StockPage /> },
        { path: V2_SEGMENTS.stockArrival, element: <V2StockArrivalPage /> },
        { path: V2_SEGMENTS.stockInventory, element: <V2StockInventoryPage /> },
        { path: V2_SEGMENTS.stockNewArticle, element: <V2NewArticlePage /> },
        { path: V2_SEGMENTS.credit, element: <V2CreditPage /> },
        { path: V2_SEGMENTS.more, element: <V2MorePage />, children: moreRoutes },
        { path: V2_SEGMENTS.dashboard, element: <V2DashboardPage /> },
      ],
    },
  ];
}

export const v2Routes: RouteObject[] = v2RoutesFor(configuredAppProfile);
