import { useMemo, useState } from "react";
import { RotateCw } from "lucide-react";
import { Navigate, useNavigate } from "react-router";
import { useActiveShop } from "../../app/shopContext";
import { useGateways } from "../../core/gateways/gateways";
import { AppGatewaysProvider } from "../../core/gateways/GatewaysProvider";
import { createHttpPurchasing } from "../../core/gateways/httpPurchasing";
import type { PurchaseLocation, PurchasingGateway } from "../../core/gateways/purchasingContract";
import { useActivePieceWords } from "../../core/profile/activeProfile";
import { useServices } from "../../core/services/servicesContext";
import { businessDate } from "../../features/expenses/businessDay";
import { locationChoice } from "../../features/sales/saleLocation";
import { PieceWordsContext } from "../../features/sales/saleStock";
import { useLookup } from "../../features/sales/useLookup";
import { useV2Profile } from "../profile/v2ProfileContext";
import { Button, EmptyState, Skeleton } from "../../shared/ui";
import { resolveModes } from "../sale/saleCommand";
import { SaleTopBar } from "../sale/SaleTopBar";
import { V2_SEGMENTS, v2Path } from "../shell/v2Paths";
import { recordedArrivalOf } from "./arrival/arrivalCommand";
import { ArrivalScreen } from "./arrival/ArrivalScreen";
import { ARRIVAL_TITLE } from "./arrival/arrivalText";
import { recordedState } from "./arrival/recordedArrival";

export const SETUP_OFFLINE = "Connexion nécessaire pour ouvrir un arrivage.";

/** Lieux de réception proposés : actifs, boutique d'abord puis dans l'ordre réglé. */
function receptionsOf(locations: PurchaseLocation[] | null): PurchaseLocation[] | null {
  if (locations === null) return null;
  const active = locations.filter((place) => place.active);
  if (active.length === 0) throw new Error("Aucun lieu actif pour recevoir l'arrivage");
  return active.sort(
    (a, b) =>
      Number(b.is_point_of_sale) - Number(a.is_point_of_sale) || a.display_order - b.display_order,
  );
}

/**
 * Nouvel arrivage v2 (docs/parcours/stock.md, étapes 1 à 4 bis) : gérant seulement — un autre
 * rôle est renvoyé à la liste du stock. Préparation (fournisseurs, mode espèces, lieu de
 * réception = point de vente ; Motos : lieux au choix), l'écran unique, puis retour à la liste avec le bandeau.
 */
export function V2StockArrivalPage() {
  const { shopId, role } = useActiveShop();
  const services = useServices();
  const gateway = useMemo(() => createHttpPurchasing(services), [services]);
  const words = useActivePieceWords();
  if (role !== "owner") return <Navigate to={v2Path(shopId, V2_SEGMENTS.stock)} replace />;
  return (
    <AppGatewaysProvider>
      <PieceWordsContext.Provider value={words}>
        <ArrivalSetupGate shopId={shopId} gateway={gateway} />
      </PieceWordsContext.Provider>
    </AppGatewaysProvider>
  );
}

function ArrivalSetupGate({ shopId, gateway }: { shopId: string; gateway: PurchasingGateway }) {
  const { catalog } = useGateways();
  const { stockByLocation } = useV2Profile();
  const navigate = useNavigate();
  const stock = v2Path(shopId, V2_SEGMENTS.stock);
  const exit = () => void navigate(stock);
  const [attempt, setAttempt] = useState(0);
  const setup = useLookup(`${shopId}:${String(attempt)}`, async () => {
    const [suppliers, modes, sale, receptions] = await Promise.all([
      gateway.suppliers(shopId),
      gateway.paymentModes(shopId),
      catalog.saleSetup(shopId),
      // Motos : la réception se choisit parmi les lieux actifs (motos.md « Arrivage »).
      stockByLocation ? gateway.locations(shopId) : Promise.resolve(null),
    ]);
    const cashModeId = resolveModes(modes.filter((m) => m.active)).cash.id;
    return { suppliers, cashModeId, sale, receptions: receptionsOf(receptions) };
  });
  if (setup.status !== "ready") {
    return (
      <>
        <SaleTopBar title={ARRIVAL_TITLE} onBack={exit} />
        {setup.status === "loading" ? (
          <Skeleton lines={4} label="Préparation de l'arrivage…" />
        ) : (
          <EmptyState
            message={SETUP_OFFLINE}
            action={
              <Button
                variant="secondary"
                icon={RotateCw}
                onClick={() => {
                  setAttempt((n) => n + 1);
                }}
              >
                Réessayer
              </Button>
            }
          />
        )}
      </>
    );
  }
  const choice = locationChoice(setup.value.sale, "owner");
  if (choice.status === "none") {
    return (
      <>
        <SaleTopBar title={ARRIVAL_TITLE} onBack={exit} />
        <EmptyState message={choice.message} />
      </>
    );
  }
  return (
    <ArrivalScreen
      shopId={shopId}
      gateway={gateway}
      suppliers={setup.value.suppliers}
      cashModeId={setup.value.cashModeId}
      location={choice.initial}
      receptions={setup.value.receptions}
      today={businessDate(new Date())}
      onRecorded={(purchase) =>
        void navigate(stock, { state: recordedState(recordedArrivalOf(purchase)) })
      }
      onExit={exit}
    />
  );
}
