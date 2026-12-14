import type { ReactNode } from "react";
import { Outlet, useLocation, useNavigate, useParams } from "react-router";
import { NotFoundPage } from "../../app/NotFoundPage";
import { PROFILE_UNAVAILABLE } from "../../app/ShopShell";
import type { ActiveShop } from "../../app/shopContext";
import { useShopLogoState } from "../../app/useShopLogoState";
import type { ShopMembership } from "../../core/auth/me";
import { ModulesContext } from "../../core/profile/modulesContext";
import { ShopLogoContext } from "../../core/profile/shopLogoContext";
import { useShopProfile } from "../../core/profile/useShopProfile";
import { useSignedIn } from "../../core/services/servicesContext";
import { BottomNav, EmptyState, Skeleton } from "../../shared/ui";
import { useTextileTheme } from "./useTextileTheme";
import { V2Header } from "./V2Header";
import { activeV2Tab, v2NavItems } from "./v2Nav";
import { V2_SEGMENTS, v2Path } from "./v2Paths";

/** Profil servi par une boutique que la v2 sait ouvrir. */
const V2_SHOP_PROFILE = "textile";
/** Parcours immersifs (vente, arrivage, inventaire) : barre du haut propre, sortie par ‹. */
const IMMERSIVE: readonly string[] = [
  V2_SEGMENTS.newSale,
  V2_SEGMENTS.stockArrival,
  V2_SEGMENTS.stockInventory,
];

function notTextileMessage(profileLabel: string): string {
  return `Cette boutique utilise le profil « ${profileLabel} ». L'interface v2 est réservée aux boutiques Textile.`;
}

/**
 * Coquille de l'interface Textile v2 (`/v2/s/{shopId}/…`). Boutique et rôle lus comme la v1
 * (`useSignedIn` → adhésion, `useShopProfile` → profil et modules) ; une boutique d'un autre
 * profil est refusée par un écran clair (fail-fast, jamais de page blanche).
 */
export function V2Shell() {
  const me = useSignedIn();
  const { shopId = "" } = useParams();
  useTextileTheme();
  const membership = me.shops.find((shop) => shop.shopId === shopId);
  if (membership === undefined) return <NotFoundPage />;
  return <V2Frame key={shopId} membership={membership} />;
}

function V2Frame({ membership }: { membership: ShopMembership }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { shopId, role, shopName } = membership;
  const state = useShopProfile(shopId, role);
  const logo = useShopLogoState(state.status === "ready" ? state.profile.logoPath : null);
  // Pendant une vente ou un arrivage : ni en-tête ni barre du bas, on sort par ‹.
  const immersive = IMMERSIVE.some((segment) => pathname === v2Path(shopId, segment));
  // Tableau de bord sur ordinateur (Figma D0) : contenu sur 1216 px, pas la colonne de 600 px.
  const wide = pathname === v2Path(shopId, V2_SEGMENTS.dashboard) ? "lg:max-w-304 lg:px-8" : "";

  const frame = (content: ReactNode, nav?: ReactNode) => (
    <div className={`min-h-screen bg-bg ${immersive ? "" : "pb-24"}`}>
      {!immersive && (
        <V2Header
          shopName={shopName}
          logoSrc={logo.src}
          onAccountClick={() => void navigate(v2Path(shopId, V2_SEGMENTS.account))}
        />
      )}
      <main className={`mx-auto flex w-full max-w-150 flex-col gap-4 p-4 ${wide}`}>{content}</main>
      {!immersive && nav}
    </div>
  );

  if (state.status === "loading") {
    return (
      <main className="mx-auto flex w-full max-w-150 flex-col gap-4 p-4">
        <Skeleton lines={4} label="Ouverture de la boutique…" />
      </main>
    );
  }
  if (state.status === "unavailable") return frame(<EmptyState message={PROFILE_UNAVAILABLE} />);
  const { modules, profile } = state;
  if (profile.code !== V2_SHOP_PROFILE) {
    return frame(
      <section className="flex flex-col gap-4">
        <h1 className="m-0 text-title font-bold text-text">Boutique non prise en charge</h1>
        <EmptyState message={notTextileMessage(profile.label)} />
      </section>,
    );
  }
  const active: ActiveShop = { shopId, shopName, role, profile };
  return (
    <ModulesContext.Provider value={modules}>
      <ShopLogoContext.Provider value={logo}>
        {frame(
          <Outlet context={active} />,
          <BottomNav
            items={v2NavItems(shopId)}
            activeKey={activeV2Tab(pathname, shopId)}
            onNavigate={(item, event) => {
              event.preventDefault();
              void navigate(item.href);
            }}
          />,
        )}
      </ShopLogoContext.Provider>
    </ModulesContext.Provider>
  );
}
