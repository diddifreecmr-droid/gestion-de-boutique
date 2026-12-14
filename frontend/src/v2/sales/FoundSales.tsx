import type { HomeLoad } from "../home/useHomeLoad";
import type { SaleRefsV2 } from "./salesRefs";
import { SalesList } from "./SalesList";
import { bothReady, useSalesSearch } from "./useSalesDay";

export interface FoundSalesProps {
  shopId: string;
  /** Recherche stabilisée, non vide. */
  query: string;
  refs: HomeLoad<SaleRefsV2>;
  onOpen: (saleId: string) => void;
  onNewSale: () => void;
}

/** Ventes trouvées par numéro ou châssis (Motos, gérant ; Figma Ventes 1), toutes dates. */
export function FoundSales({ shopId, query, refs, onOpen, onNewSale }: FoundSalesProps) {
  const found = useSalesSearch(shopId, query);
  return (
    <SalesList
      load={bothReady(refs.load, found.load)}
      flaggedOnly={false}
      searched={query}
      retry={() => {
        refs.retry();
        found.retry();
      }}
      onOpen={onOpen}
      onNewSale={onNewSale}
    />
  );
}
