import { useId } from "react";
import { Scissors } from "lucide-react";
import { useNavigate } from "react-router";
import { saleLink } from "../../features/sales/salesNav";
import { Badge, EmptyState, ListCard, ListCardRow } from "../../shared/ui";
import { V2_SEGMENTS, v2Path } from "../shell/v2Paths";
import { SectionHeader } from "../ui/SectionHeader";
import { HomePending } from "./HomePending";
import type { HomeSale, HomeSales } from "./homeSales";
import { saleTitle } from "./homeText";
import type { HomeLoad } from "./useHomeLoad";

export const NO_SALE_YET = "Pas encore de vente aujourd'hui";
export const NO_SALE_HINT = "Votre première coupe du jour apparaîtra ici.";
export const SALES_OFFLINE = "Connexion nécessaire pour afficher les ventes du jour.";
export const SALES_FAILED = "Ventes du jour indisponibles";

function subtitleOf(sale: HomeSale): string {
  const parts = [sale.summary, sale.mode, ...(sale.seller === null ? [] : [sale.seller])];
  return parts.join(" · ");
}

/** Une vente : numéro et heure, articles · mode (· vendeur), montant ; annulée : barrée. */
function SaleRow({ sale, href }: { sale: HomeSale; href: string }) {
  const navigate = useNavigate();
  return (
    <ListCardRow
      title={saleTitle(sale.number, sale.soldAt)}
      subtitle={subtitleOf(sale)}
      amount={sale.total}
      cancelled={sale.cancelled}
      {...(sale.cancelled ? { badge: <Badge status="danger">Annulée</Badge> } : {})}
      onOpen={() => void navigate(href)}
    />
  );
}

function SalesList({ shopId, label, sales }: { shopId: string; label: string; sales: HomeSale[] }) {
  if (sales.length === 0) {
    return (
      <EmptyState
        icon={Scissors}
        message={NO_SALE_YET}
        action={<p className="m-0 text-body text-text-muted">{NO_SALE_HINT}</p>}
      />
    );
  }
  const list = v2Path(shopId, V2_SEGMENTS.sales);
  return (
    <ListCard label={label}>
      {sales.map((sale) => (
        <SaleRow key={sale.id} sale={sale} href={`${list}${saleLink(sale.id)}`} />
      ))}
    </ListCard>
  );
}

/**
 * « Mes dernières ventes » (vendeur) ou « Dernières ventes » (gérant, tous les vendeurs) :
 * les 5 dernières du jour, « Tout voir » ouvre l'écran Ventes v2. Début de journée :
 * « Pas encore de vente aujourd'hui ».
 */
export function RecentSalesSection({
  shopId,
  title,
  load,
  retry,
}: {
  shopId: string;
  title: string;
} & HomeLoad<HomeSales>) {
  const id = useId();
  const navigate = useNavigate();
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <SectionHeader
        id={id}
        title={title}
        action={{
          label: "Tout voir",
          onClick: () => void navigate(v2Path(shopId, V2_SEGMENTS.sales)),
        }}
      />
      {load.status === "ready" ? (
        <SalesList shopId={shopId} label={title} sales={load.value.recent} />
      ) : (
        <HomePending
          load={load}
          retry={retry}
          label="Lecture des ventes du jour…"
          offlineMessage={SALES_OFFLINE}
          failedMessage={SALES_FAILED}
        />
      )}
    </section>
  );
}
