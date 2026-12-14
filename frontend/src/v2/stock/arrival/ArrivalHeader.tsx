import type { SaleLocation } from "../../../core/gateways/catalogContract";
import type {
  PurchaseLocation,
  PurchasingGateway,
  Supplier,
} from "../../../core/gateways/purchasingContract";
import { ChoiceChips } from "../../../shared/ui";
import type { ArrivalDraft } from "./arrivalDraft";
import { SupplierBlock } from "./SupplierBlock";

export const RECEPTION_LABEL = "Lieu de réception";

export interface ArrivalHeaderProps {
  shopId: string;
  gateway: PurchasingGateway;
  suppliers: readonly Supplier[];
  onCreated: (supplier: Supplier) => void;
  draft: ArrivalDraft;
  patch: (changes: Partial<ArrivalDraft>) => void;
  errors: { supplier?: string | undefined; date?: string | undefined };
  collapsed: boolean;
  onExpand: () => void;
  /** Lieux où recevoir (Motos) ; `null` : la réception réglée pour la boutique, sans choix. */
  receptions: readonly PurchaseLocation[] | null;
  /** Lieu montré d'office : le point de vente (Garoua). */
  location: SaleLocation;
}

/**
 * En-tête de l'arrivage : bon de livraison (fournisseur, n° du bon, date) puis, en Motos, le
 * « Lieu de réception » — Garoua d'office, Garoua-Boulaï ou Ngaoundéré (motos.md « Arrivage »).
 */
export function ArrivalHeader(props: ArrivalHeaderProps) {
  const { draft, patch, receptions, location } = props;
  const chosen = draft.receptionId ?? location.id;
  const reception =
    receptions === null ? null : (
      <ChoiceChips
        label={RECEPTION_LABEL}
        compact
        options={receptions.map((place) => ({ value: place.id, label: place.name }))}
        value={chosen}
        onChange={(receptionId) => {
          patch({ receptionId });
        }}
      />
    );
  const placeName = receptions?.find((place) => place.id === chosen)?.name;
  return (
    <SupplierBlock
      shopId={props.shopId}
      gateway={props.gateway}
      suppliers={props.suppliers}
      value={draft.supplier}
      onChange={(supplier) => {
        patch({ supplier });
      }}
      onCreated={props.onCreated}
      invoiceRef={draft.invoiceRef}
      onInvoiceRef={(invoiceRef) => {
        patch({ invoiceRef });
      }}
      date={draft.date}
      onDate={(date) => {
        patch({ date });
      }}
      errors={props.errors}
      collapsed={props.collapsed}
      onExpand={props.onExpand}
      reception={reception}
      receptionName={placeName}
    />
  );
}
