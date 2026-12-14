import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { useGateways } from "../../core/gateways/gateways";
import type { SaleResult } from "../../core/gateways/salesContract";
import { Badge, Button } from "../../shared/ui";
import { HomePending } from "../home/HomePending";
import { saleTitle } from "../home/homeText";
import { useHomeLoad, type HomeLoad } from "../home/useHomeLoad";
import { CancelFlagAction } from "./CancelFlagAction";
import { isCancelled } from "./salesDay";
import { cancellationText, canFlag, flagText, type SaleRefsV2 } from "./salesRefs";
import { SaleLines, SalePayments } from "./SaleSheetParts";
import { bothReady } from "./useSalesDay";

export const BACK_TO_SALES = "Retour aux ventes";
export const SALE_OFFLINE = "Connexion nécessaire pour afficher la vente.";
export const SALE_FAILED = "Vente indisponible";

export interface SaleSheetProps {
  shopId: string;
  id: string;
  refs: HomeLoad<SaleRefsV2>;
  onBack: () => void;
  /** La vente vient d'être signalée : la liste et ses chiffres sont relus. */
  onFlagged: () => void;
}

/**
 * Fiche compacte d'une vente v2 : articles, paiement, mentions d'annulation (le gérant lit qui
 * a signalé et pourquoi), « Annuler la vente » pour le vendeur sur la sienne et pour le gérant.
 * Pas d'annulation complète avec retour au stock ici (à décider plus tard, parcours Ventes).
 */
export function SaleSheet({ shopId, id, refs, onBack, onFlagged }: SaleSheetProps) {
  const { sales } = useGateways();
  const sale = useHomeLoad(`v2-sale:${shopId}:${id}`, () => sales.getSale(shopId, id));
  const [updated, setUpdated] = useState<SaleResult | null>(null);
  const load = bothReady(refs.load, sale.load);
  const retry = () => {
    refs.retry();
    sale.retry();
  };
  return (
    <>
      <Button variant="ghost" icon={ArrowLeft} onClick={onBack}>
        {BACK_TO_SALES}
      </Button>
      {load.status === "ready" ? (
        <Sheet
          shopId={shopId}
          sale={updated ?? load.value[1]}
          refs={load.value[0]}
          onFlagged={(flagged) => {
            setUpdated(flagged);
            onFlagged();
          }}
        />
      ) : (
        <HomePending
          load={load}
          retry={retry}
          label="Lecture de la vente…"
          offlineMessage={SALE_OFFLINE}
          failedMessage={SALE_FAILED}
        />
      )}
    </>
  );
}

function Sheet({
  shopId,
  sale,
  refs,
  onFlagged,
}: {
  shopId: string;
  sale: SaleResult;
  refs: SaleRefsV2;
  onFlagged: (sale: SaleResult) => void;
}) {
  const mentions = [cancellationText(sale, refs), flagText(sale, refs)].filter(
    (text): text is string => text !== null,
  );
  return (
    <>
      <div className="flex flex-col items-start gap-2">
        <h1 className="m-0 text-title font-bold text-text">
          Vente {saleTitle(sale.number, sale.sold_at)}
        </h1>
        <div className="flex flex-wrap gap-2">
          {isCancelled(sale) && <Badge status="danger">Annulée</Badge>}
          {sale.kind === "credit" && <Badge status="credit">Crédit</Badge>}
        </div>
        {mentions.map((text) => (
          <p key={text} className="m-0 text-body text-text">
            {text}
          </p>
        ))}
      </div>
      <SaleLines sale={sale} />
      <SalePayments sale={sale} refs={refs} />
      {canFlag(sale, refs) && (
        <CancelFlagAction shopId={shopId} sale={sale} onFlagged={onFlagged} />
      )}
    </>
  );
}
