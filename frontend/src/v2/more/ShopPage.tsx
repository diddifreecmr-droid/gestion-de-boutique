import { useState } from "react";
import { useNavigate } from "react-router";
import { useActiveShop } from "../../app/shopContext";
import type { ShopSettings } from "../../core/gateways/shopAdminContract";
import { LogoSection } from "../../features/shopSettings/shop/LogoSection";
import { HomePending } from "../home/HomePending";
import { useHomeLoad } from "../home/useHomeLoad";
import { V2_SEGMENTS, v2Path } from "../shell/v2Paths";
import { V2TopBar } from "../ui/V2TopBar";
import { useMoreDeps } from "./moreDeps";
import { SHOP_FAILED, SHOP_NAME, SHOP_NAME_HINT, SHOP_OFFLINE, SHOP_TITLE } from "./settingsText";

/**
 * Boutique (P9, gérant) : le nom (lu dans les réglages ; il se change depuis la console de la
 * plateforme, pas depuis l'application) et le logo facultatif, par la section « Logo » des
 * réglages existants (envoi, aperçu, retrait ; l'en-tête change aussitôt).
 */
export function ShopPage() {
  const { shopId } = useActiveShop();
  const navigate = useNavigate();
  const { admin } = useMoreDeps();
  const { load, retry } = useHomeLoad(`v2-shop-settings:${shopId}`, () => admin.settings(shopId));
  const [saved, setSaved] = useState<ShopSettings | null>(null);
  return (
    <>
      <V2TopBar
        title={SHOP_TITLE}
        onBack={() => void navigate(v2Path(shopId, V2_SEGMENTS.moreSettings))}
      />
      {load.status !== "ready" ? (
        <HomePending
          load={load}
          retry={retry}
          label="Lecture des réglages…"
          offlineMessage={SHOP_OFFLINE}
          failedMessage={SHOP_FAILED}
        />
      ) : (
        <Sections shopId={shopId} settings={saved ?? load.value} onSaved={setSaved} />
      )}
    </>
  );
}

function Sections({
  shopId,
  settings,
  onSaved,
}: {
  shopId: string;
  settings: ShopSettings;
  onSaved: (settings: ShopSettings) => void;
}) {
  return (
    <>
      <section
        aria-label={SHOP_NAME}
        className="flex flex-col gap-1 rounded-lg bg-surface p-4 shadow-card"
      >
        <span className="text-body text-text-muted">{SHOP_NAME}</span>
        <strong className="text-lead font-semibold text-text">{settings.header.name}</strong>
        <span className="text-body text-text-muted">{SHOP_NAME_HINT}</span>
      </section>
      <LogoSection shopId={shopId} settings={settings} onSaved={onSaved} />
    </>
  );
}
