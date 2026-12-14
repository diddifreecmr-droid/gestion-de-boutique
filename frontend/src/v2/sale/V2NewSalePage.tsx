import { useState } from "react";
import { RotateCw } from "lucide-react";
import { useNavigate } from "react-router";
import { useActiveShop } from "../../app/shopContext";
import type { Role } from "../../core/auth/me";
import type { SaleSetup } from "../../core/gateways/catalogContract";
import { useGateways } from "../../core/gateways/gateways";
import { AppGatewaysProvider } from "../../core/gateways/GatewaysProvider";
import type { SaleResult } from "../../core/gateways/salesContract";
import { pieceWords } from "../../core/profile/pieceWords";
import { ReceiptPrint } from "../../features/sales/ReceiptPrint";
import { SaleConfirmation } from "../../features/sales/SaleConfirmation";
import { locationChoice } from "../../features/sales/saleLocation";
import { SALE_ROLES } from "../../features/sales/saleRoles";
import { PieceWordsContext } from "../../features/sales/saleStock";
import { useLookup } from "../../features/sales/useLookup";
import { Button, EmptyState, Skeleton } from "../../shared/ui";
import { V2_SEGMENTS, v2Path } from "../shell/v2Paths";
import { resolveModes } from "./saleCommand";
import { SaleScreen } from "./SaleScreen";
import { SaleTopBar } from "./SaleTopBar";

export const SETUP_OFFLINE = "Connexion nécessaire pour ouvrir une vente.";
export const BACK_HOME = "Retour à l'accueil";
export const NO_SALE_FOR_ROLE =
  "La vente v2 est réservée au gérant et au vendeur. Utilisez l'écran de vente habituel.";

/**
 * Nouvelle vente v2 (docs/parcours/nouvelle-vente.md) : préparation (lieu, modes), l'écran
 * unique, puis la confirmation et le reçu (composants de la v1 réutilisés).
 */
export function V2NewSalePage() {
  const { shopId, role } = useActiveShop();
  const navigate = useNavigate();
  const home = () => void navigate(v2Path(shopId));
  if (!SALE_ROLES.includes(role)) {
    return (
      <>
        <SaleTopBar onBack={home} />
        <EmptyState message={NO_SALE_FOR_ROLE} />
      </>
    );
  }
  return (
    <AppGatewaysProvider>
      <SaleSetupGate shopId={shopId} role={role} onHome={home} />
    </AppGatewaysProvider>
  );
}

function SaleSetupGate({
  shopId,
  role,
  onHome,
}: {
  shopId: string;
  role: Role;
  onHome: () => void;
}) {
  const { catalog } = useGateways();
  const [attempt, setAttempt] = useState(0);
  const setup = useLookup(`${shopId}:${String(attempt)}`, () => catalog.saleSetup(shopId));
  if (setup.status !== "ready") {
    return (
      <>
        <SaleTopBar onBack={onHome} />
        {setup.status === "loading" ? (
          <Skeleton lines={4} label="Préparation de la vente…" />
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
  return <SaleFlow shopId={shopId} role={role} setup={setup.value} onHome={onHome} />;
}

function SaleFlow(props: { shopId: string; role: Role; setup: SaleSetup; onHome: () => void }) {
  const { shopId, role, setup, onHome } = props;
  const navigate = useNavigate();
  /** Étape 8 : « Voir le détail de la vente » ouvre sa fiche dans Ventes (`?id=`). */
  const onSale = (saleId: string) => {
    const search = new URLSearchParams({ id: saleId }).toString();
    void navigate(`${v2Path(shopId, V2_SEGMENTS.sales)}?${search}`);
  };
  const [recorded, setRecorded] = useState<SaleResult | null>(null);
  const [printing, setPrinting] = useState(false);
  const [round, setRound] = useState(0);
  const choice = locationChoice(setup, role);
  if (choice.status === "none") {
    return (
      <>
        <SaleTopBar onBack={onHome} />
        <EmptyState message={choice.message} />
      </>
    );
  }
  if (recorded !== null && printing) {
    return (
      <ReceiptPrint
        shopId={shopId}
        saleId={recorded.id}
        onDone={() => {
          setPrinting(false);
        }}
      />
    );
  }
  if (recorded !== null) {
    return (
      <>
        <SaleTopBar onBack={onHome} backLabel={BACK_HOME} />
        <SaleConfirmation
          shopId={shopId}
          sale={recorded}
          onPrint={() => {
            setPrinting(true);
          }}
          onDetail={() => {
            onSale(recorded.id);
          }}
          onNewSale={() => {
            setRecorded(null);
            setRound((n) => n + 1);
          }}
        />
      </>
    );
  }
  return (
    <PieceWordsContext.Provider value={pieceWords(setup.piece_label)}>
      <SaleScreen
        key={round}
        shopId={shopId}
        location={choice.initial}
        modes={resolveModes(setup.payment_modes)}
        onRecorded={setRecorded}
        onExit={onHome}
      />
    </PieceWordsContext.Provider>
  );
}
