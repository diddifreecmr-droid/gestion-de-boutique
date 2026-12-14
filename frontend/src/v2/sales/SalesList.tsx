import { ReceiptText } from "lucide-react";
import type { SalePage } from "../../core/gateways/salesContract";
import { Badge, Button, EmptyState, ListCard, ListCardRow } from "../../shared/ui";
import { HomePending } from "../home/HomePending";
import { useV2Profile } from "../profile/v2ProfileContext";
import { saleTitle } from "../home/homeText";
import type { Load } from "../home/useHomeLoad";
import { toDaySale, type DaySale } from "./salesDay";
import type { SaleRefsV2 } from "./salesRefs";

export const NO_SALE_THAT_DAY = "Aucune vente ce jour";
export const NO_SALE_HINT =
  "Chaque vente enregistrée apparaîtra ici, avec son numéro et son montant.";
export const NO_FLAGGED_SALE = "Aucune vente annulée ce jour";
export const LIST_OFFLINE = "Connexion nécessaire pour afficher les ventes.";
export const LIST_FAILED = "Ventes indisponibles";
export const LIST_LABEL = "Ventes du jour";
export const FLAGGED_LABEL = "Ventes annulées du jour";
export const FOUND_LABEL = "Ventes trouvées";
const noSaleFound = (query: string) => `Aucune vente ne correspond à « ${query.trim()} »`;

function subtitleOf(sale: DaySale): string {
  const parts = [sale.summary, sale.mode, ...(sale.seller === null ? [] : [sale.seller])];
  return parts.join(" · ");
}

/** Une vente : numéro et heure, articles · mode (· vendeur), montant ; annulée : barrée. */
function SaleRow({ sale, onOpen }: { sale: DaySale; onOpen: () => void }) {
  const badge = sale.cancelled ? (
    <Badge status="danger">Annulée</Badge>
  ) : sale.credit ? (
    <Badge status="credit">Crédit</Badge>
  ) : undefined;
  return (
    <ListCardRow
      title={saleTitle(sale.number, sale.soldAt)}
      subtitle={subtitleOf(sale)}
      amount={sale.total}
      cancelled={sale.cancelled}
      {...(badge === undefined ? {} : { badge })}
      onOpen={onOpen}
    />
  );
}

export interface SalesListProps {
  load: Load<[SaleRefsV2, SalePage]>;
  flaggedOnly: boolean;
  /** Recherche tapée (Motos, gérant) : la liste montre les ventes trouvées. */
  searched?: string;
  retry: () => void;
  onOpen: (id: string) => void;
  onNewSale: () => void;
}

/**
 * La liste du jour (plus récentes en haut) ou l'état vide (Figma « EmptyState ») avec
 * « Enregistrer une vente » ; en attente : squelette, hors connexion ou refus : phrase et
 * « Réessayer ».
 */
export function SalesList(props: SalesListProps) {
  const { load, flaggedOnly, searched, retry, onOpen, onNewSale } = props;
  const { vehicleLine } = useV2Profile();
  if (load.status !== "ready") {
    return (
      <HomePending
        load={load}
        retry={retry}
        label="Lecture des ventes…"
        offlineMessage={LIST_OFFLINE}
        failedMessage={LIST_FAILED}
      />
    );
  }
  const [refs, page] = load.value;
  if (page.items.length === 0 && searched !== undefined) {
    return <EmptyState icon={ReceiptText} message={noSaleFound(searched)} />;
  }
  if (page.items.length === 0) {
    return (
      <EmptyState
        icon={ReceiptText}
        message={flaggedOnly ? NO_FLAGGED_SALE : NO_SALE_THAT_DAY}
        action={
          flaggedOnly ? undefined : (
            <>
              <p className="m-0 text-body text-text-muted">{NO_SALE_HINT}</p>
              <Button variant="secondary" onClick={onNewSale}>
                Enregistrer une vente
              </Button>
            </>
          )
        }
      />
    );
  }
  return (
    <ListCard
      label={searched !== undefined ? FOUND_LABEL : flaggedOnly ? FLAGGED_LABEL : LIST_LABEL}
    >
      {page.items.map((sale) => {
        const row = toDaySale(sale, refs, vehicleLine);
        return (
          <SaleRow
            key={row.id}
            sale={row}
            onOpen={() => {
              onOpen(row.id);
            }}
          />
        );
      })}
    </ListCard>
  );
}
