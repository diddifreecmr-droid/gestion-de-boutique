import { ArrowLeftRight, LayoutGrid, LogOut, Settings, ShoppingCart, Wallet } from "lucide-react";
import { useNavigate } from "react-router";
import { useActiveShop } from "../../app/shopContext";
import { ListCard, ListCardRow } from "../../shared/ui";
import { useV2Profile } from "../profile/v2ProfileContext";
import { V2_SEGMENTS, v2Path } from "../shell/v2Paths";
import { MenuTile, MenuTileGrid } from "../ui/MenuTile";
import {
  ACCOUNT,
  ACCOUNT_DETAIL,
  DASHBOARD,
  EXPENSES,
  MORE_TITLE,
  SETTINGS,
  SIGN_OUT,
  SUPPLIERS,
  TILES_LABEL,
  TRANSFERS,
  TRANSFERS_DETAIL,
} from "./moreText";
import { useSignOut } from "./SignOutDialogs";

/**
 * Plus (P0, P0 bis) : le gérant a quatre tuiles — Tableau de bord, Arrivages et fournisseurs,
 * Dépenses, Réglages (+ « Déplacements » en Motos) ; le vendeur n'a que « Mon compte » et « Se
 * déconnecter », le comptable Motos aussi « Déplacements » (deplacements.md). Clients,
 * Journal et Import ne sont **pas** affichés (le code reste, décision du 2026-12-12).
 */
export function MoreTiles() {
  const { shopId, role } = useActiveShop();
  const navigate = useNavigate();
  const signOut = useSignOut();
  const { transfers } = useV2Profile();
  const go = (segment: string) => () => void navigate(v2Path(shopId, segment));
  return (
    <>
      <h1 className="m-0 text-title font-bold text-text">{MORE_TITLE}</h1>
      {role === "owner" ? (
        <MenuTileGrid label={TILES_LABEL}>
          <MenuTile icon={LayoutGrid} label={DASHBOARD} onClick={go(V2_SEGMENTS.dashboard)} />
          <MenuTile icon={ShoppingCart} label={SUPPLIERS} onClick={go(V2_SEGMENTS.moreSuppliers)} />
          {transfers && (
            <MenuTile
              icon={ArrowLeftRight}
              label={TRANSFERS}
              onClick={go(V2_SEGMENTS.moreTransfers)}
            />
          )}
          <MenuTile icon={Wallet} label={EXPENSES} onClick={go(V2_SEGMENTS.moreExpenses)} />
          <MenuTile icon={Settings} label={SETTINGS} onClick={go(V2_SEGMENTS.moreSettings)} />
        </MenuTileGrid>
      ) : (
        <ListCard label={ACCOUNT}>
          {role === "accountant" && transfers && (
            <ListCardRow
              title={TRANSFERS}
              subtitle={TRANSFERS_DETAIL}
              onOpen={go(V2_SEGMENTS.moreTransfers)}
            />
          )}
          <ListCardRow title={ACCOUNT} subtitle={ACCOUNT_DETAIL} onOpen={go(V2_SEGMENTS.account)} />
          <ListCardRow
            title={SIGN_OUT}
            badge={<LogOut aria-hidden="true" className="size-6 text-primary" />}
            onOpen={signOut.start}
          />
        </ListCard>
      )}
      {signOut.dialogs}
    </>
  );
}
