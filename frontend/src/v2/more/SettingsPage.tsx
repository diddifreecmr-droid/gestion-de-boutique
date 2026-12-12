import { useNavigate } from "react-router";
import { useActiveShop } from "../../app/shopContext";
import { ListCard, ListCardRow } from "../../shared/ui";
import { V2_SEGMENTS, v2Path } from "../shell/v2Paths";
import { V2TopBar } from "../ui/V2TopBar";
import {
  ACCOUNT,
  ACCOUNT_DETAIL,
  SELLERS,
  SELLERS_DETAIL,
  SETTINGS,
  SETTINGS_LABEL,
  SHOP,
  SHOP_DETAIL,
} from "./moreText";

/** Réglages (P6, gérant) : trois rubriques — Boutique, Vendeurs, Mon compte. */
export function SettingsPage() {
  const { shopId } = useActiveShop();
  const navigate = useNavigate();
  const go = (segment: string) => () => void navigate(v2Path(shopId, segment));
  return (
    <>
      <V2TopBar title={SETTINGS} onBack={go(V2_SEGMENTS.more)} />
      <ListCard label={SETTINGS_LABEL}>
        <ListCardRow title={SHOP} subtitle={SHOP_DETAIL} onOpen={go(V2_SEGMENTS.moreShop)} />
        <ListCardRow
          title={SELLERS}
          subtitle={SELLERS_DETAIL}
          onOpen={go(V2_SEGMENTS.moreSellers)}
        />
        <ListCardRow title={ACCOUNT} subtitle={ACCOUNT_DETAIL} onOpen={go(V2_SEGMENTS.account)} />
      </ListCard>
    </>
  );
}
