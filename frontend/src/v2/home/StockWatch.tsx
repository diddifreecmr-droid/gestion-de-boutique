import { useId } from "react";
import { PackageCheck } from "lucide-react";
import { useNavigate } from "react-router";
import { useActivePieceWords } from "../../core/profile/activeProfile";
import { quantityText, rollsText } from "../../features/stock/quantities";
import type { StockLine } from "../../features/stock/stockView";
import { Badge, EmptyState, ListCard, ListCardRow } from "../../shared/ui";
import { V2_SEGMENTS, v2Path } from "../shell/v2Paths";
import { SectionHeader } from "../ui/SectionHeader";
import { HomePending } from "./HomePending";
import type { StockWatch } from "./stockAlerts";
import type { HomeLoad } from "./useHomeLoad";

export const NO_STOCK_ALERT = "Aucun tissu en rupture ni en stock bas";
export const STOCK_OFFLINE = "Connexion nécessaire pour afficher le stock.";
export const STOCK_FAILED = "Stock indisponible";

/** Un article : nom, quantité (« 0 m », « 7 rouleaux + 12 m »), pastille Rupture / Stock bas. */
function WatchRow({ line, onOpen }: { line: StockLine; onOpen: () => void }) {
  const words = useActivePieceWords();
  const quantity =
    line.rolls === null
      ? quantityText(line.total, line.unit)
      : rollsText(line.rolls, line.unit, words);
  const badge =
    line.status === "out" ? (
      <Badge status="danger">Rupture</Badge>
    ) : (
      <Badge status="warning">Stock bas</Badge>
    );
  return <ListCardRow title={line.name} subtitle={quantity} badge={badge} onOpen={onOpen} />;
}

/**
 * « Stock à surveiller » (gérant seulement, Figma A1) : ruptures et stock bas, « Voir le stock »
 * ouvre l'écran Stock v2. Rien à surveiller : une phrase, jamais un bloc vide.
 */
export function StockWatchSection({
  shopId,
  load,
  retry,
}: { shopId: string } & HomeLoad<StockWatch>) {
  const id = useId();
  const navigate = useNavigate();
  const openStock = () => void navigate(v2Path(shopId, V2_SEGMENTS.stock));
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <SectionHeader
        id={id}
        title="Stock à surveiller"
        action={{ label: "Voir le stock", onClick: openStock }}
      />
      {load.status !== "ready" ? (
        <HomePending
          load={load}
          retry={retry}
          label="Lecture du stock…"
          offlineMessage={STOCK_OFFLINE}
          failedMessage={STOCK_FAILED}
        />
      ) : load.value.lines.length === 0 ? (
        <EmptyState icon={PackageCheck} message={NO_STOCK_ALERT} />
      ) : (
        <ListCard label="Stock à surveiller">
          {load.value.lines.map((line) => (
            <WatchRow key={line.articleId} line={line} onOpen={openStock} />
          ))}
        </ListCard>
      )}
    </section>
  );
}
