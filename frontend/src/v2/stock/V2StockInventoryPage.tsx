import { useMemo } from "react";
import { PackageOpen } from "lucide-react";
import { Navigate, useNavigate } from "react-router";
import { useActiveShop } from "../../app/shopContext";
import { createHttpStock } from "../../core/gateways/httpStock";
import { useActivePieceWords } from "../../core/profile/activeProfile";
import { useServices } from "../../core/services/servicesContext";
import { EmptyState } from "../../shared/ui";
import { HomePending } from "../home/HomePending";
import { SaleTopBar } from "../sale/SaleTopBar";
import { V2_SEGMENTS, v2Path } from "../shell/v2Paths";
import { countedLocation } from "./inventory/inventoryCounts";
import { InventoryScreen } from "./inventory/InventoryScreen";
import { INVENTORY_TITLE } from "./inventory/inventoryText";
import { recordedInventoryState } from "./inventory/recordedInventory";
import { STOCK_FAILED, STOCK_OFFLINE } from "./StockScreen";
import { useStockMatrix } from "./useStockMatrix";

export const NOTHING_TO_COUNT =
  "Aucun article à compter : « Ajouter un article » crée le premier.";

/**
 * Inventaire v2 (docs/parcours/stock.md, étapes 5 à 5 ter) : gérant seulement — un autre rôle
 * est renvoyé à la liste du stock. Le stock actuel pré-remplit le comptage ; la validation
 * revient à la liste avec le bandeau « Inventaire enregistré ».
 */
export function V2StockInventoryPage() {
  const { shopId, role } = useActiveShop();
  if (role !== "owner") return <Navigate to={v2Path(shopId, V2_SEGMENTS.stock)} replace />;
  return <InventoryGate shopId={shopId} />;
}

function InventoryGate({ shopId }: { shopId: string }) {
  const services = useServices();
  const gateway = useMemo(() => createHttpStock(services), [services]);
  const words = useActivePieceWords();
  const navigate = useNavigate();
  const stock = v2Path(shopId, V2_SEGMENTS.stock);
  const exit = () => void navigate(stock);
  const { load, retry } = useStockMatrix(shopId, "owner");
  if (load.status !== "ready") {
    return (
      <>
        <SaleTopBar title={INVENTORY_TITLE} onBack={exit} />
        <HomePending
          load={load}
          retry={retry}
          label="Lecture du stock…"
          offlineMessage={STOCK_OFFLINE}
          failedMessage={STOCK_FAILED}
        />
      </>
    );
  }
  const locationId = countedLocation(load.value);
  if (locationId === null) {
    return (
      <>
        <SaleTopBar title={INVENTORY_TITLE} onBack={exit} />
        <EmptyState icon={PackageOpen} message={NOTHING_TO_COUNT} />
      </>
    );
  }
  return (
    <InventoryScreen
      shopId={shopId}
      lines={load.value}
      locationId={locationId}
      gateway={gateway}
      services={services}
      words={words}
      onValidated={(changed) =>
        void navigate(stock, {
          state: recordedInventoryState({
            corrected: changed.length,
            names: changed.map((line) => line.display_name),
          }),
        })
      }
      onExit={exit}
    />
  );
}
