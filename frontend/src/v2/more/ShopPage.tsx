import { useState } from "react";
import { Pencil } from "lucide-react";
import { useNavigate } from "react-router";
import { useActiveShop } from "../../app/shopContext";
import type { ShopSettings } from "../../core/gateways/shopAdminContract";
import { useSession } from "../../core/services/servicesContext";
import { RenameDialog } from "../../features/settings/RenameDialog";
import { LogoSection } from "../../features/shopSettings/shop/LogoSection";
import { Button } from "../../shared/ui";
import { HomePending } from "../home/HomePending";
import { useHomeLoad } from "../home/useHomeLoad";
import { V2_SEGMENTS, v2Path } from "../shell/v2Paths";
import { NoticeBanner } from "../ui/NoticeBanner";
import { V2TopBar } from "../ui/V2TopBar";
import { useMoreDeps } from "./moreDeps";
import {
  RENAME_SHOP,
  SAVE_NAME,
  SHOP_FAILED,
  SHOP_NAME,
  SHOP_NAME_HINT,
  SHOP_OFFLINE,
  SHOP_TITLE,
  shopRenamed,
} from "./settingsText";

/**
 * Boutique (P9, gérant) : le nom (« Modifier le nom de la boutique » depuis le 15/12/2026 ; la
 * session est relue pour que l'en-tête et le choix des boutiques l'affichent aussitôt) et le
 * logo facultatif, par la section « Logo » des réglages existants (envoi, aperçu, retrait).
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
  const { admin } = useMoreDeps();
  const session = useSession();
  const [renaming, setRenaming] = useState(false);
  const [renamed, setRenamed] = useState<string | null>(null);
  const save = async (name: string) => {
    onSaved(await admin.updateSettings(shopId, { name, version: settings.version }));
    await session.loadMe();
  };
  return (
    <>
      {renamed !== null && <NoticeBanner notice={{ title: shopRenamed(renamed), detail: "" }} />}
      <section
        aria-label={SHOP_NAME}
        className="flex flex-col gap-1 rounded-lg bg-surface p-4 shadow-card"
      >
        <span className="text-body text-text-muted">{SHOP_NAME}</span>
        <strong className="text-lead font-semibold text-text">{settings.header.name}</strong>
        <span className="text-body text-text-muted">{SHOP_NAME_HINT}</span>
        <div className="pt-2">
          <Button
            variant="secondary"
            fullWidth
            icon={Pencil}
            onClick={() => {
              setRenamed(null);
              setRenaming(true);
            }}
          >
            {RENAME_SHOP}
          </Button>
        </div>
      </section>
      {renaming && (
        <RenameDialog
          title={RENAME_SHOP}
          label={SHOP_NAME}
          submitLabel={SAVE_NAME}
          initial={settings.header.name}
          save={save}
          onDone={(name) => {
            setRenaming(false);
            setRenamed(name);
          }}
          onCancel={() => {
            setRenaming(false);
          }}
        />
      )}
      <LogoSection shopId={shopId} settings={settings} onSaved={onSaved} />
    </>
  );
}
