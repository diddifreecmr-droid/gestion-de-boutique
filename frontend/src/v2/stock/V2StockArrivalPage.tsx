import { useMemo, useState } from "react";
import { RotateCw } from "lucide-react";
import { Navigate, useNavigate } from "react-router";
import { useActiveShop } from "../../app/shopContext";
import { useGateways } from "../../core/gateways/gateways";
import { AppGatewaysProvider } from "../../core/gateways/GatewaysProvider";
import { createHttpPurchasing } from "../../core/gateways/httpPurchasing";
import type { PurchasingGateway } from "../../core/gateways/purchasingContract";
import { useActivePieceWords } from "../../core/profile/activeProfile";
import { useServices } from "../../core/services/servicesContext";
import { businessDate } from "../../features/expenses/businessDay";
import { locationChoice } from "../../features/sales/saleLocation";
import { PieceWordsContext } from "../../features/sales/saleStock";
import { useLookup } from "../../features/sales/useLookup";
import { Button, EmptyState, Skeleton } from "../../shared/ui";
import { resolveModes } from "../sale/saleCommand";
import { SaleTopBar } from "../sale/SaleTopBar";
import { V2_SEGMENTS, v2Path } from "../shell/v2Paths";
import { recordedArrivalOf } from "./arrival/arrivalCommand";
import { ArrivalScreen } from "./arrival/ArrivalScreen";
import { ARRIVAL_TITLE } from "./arrival/arrivalText";
import { recordedState } from "./arrival/recordedArrival";

export const SETUP_OFFLINE = "Connexion nécessaire pour ouvrir un arrivage.";

/**
 * Nouvel arrivage v2 (docs/parcours/stock.md, étapes 1 à 4 bis) : gérant seulement — un autre
 * rôle est renvoyé à la liste du stock. Préparation (fournisseurs, mode espèces, lieu de
 * réception = point de vente), l'écran unique, puis retour à la liste avec le bandeau.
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
  const navigate = useNavigate();
  const stock = v2Path(shopId, V2_SEGMENTS.stock);
  const exit = () => void navigate(stock);
  const [attempt, setAttempt] = useState(0);
  const setup = useLookup(`${shopId}:${String(attempt)}`, async () => {
    const [suppliers, modes, sale] = await Promise.all([
      gateway.suppliers(shopId),
      gateway.paymentModes(shopId),
      catalog.saleSetup(shopId),
    ]);
    return { suppliers, cashModeId: resolveModes(modes.filter((m) => m.active)).cash.id, sale };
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
      today={businessDate(new Date())}
      onRecorded={(purchase) =>
        void navigate(stock, { state: recordedState(recordedArrivalOf(purchase)) })
      }
      onExit={exit}
    />
  );
}
