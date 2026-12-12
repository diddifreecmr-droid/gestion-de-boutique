import { CirclePlus, ClipboardList, Plus } from "lucide-react";
import { useNavigate } from "react-router";
import { Button } from "../../shared/ui";
import { V2_SEGMENTS, v2Path } from "../shell/v2Paths";

export const NEW_ARRIVAL = "Nouvel arrivage";
export const ADD_ARTICLE = "Ajouter un article";
export const DO_INVENTORY = "Faire l'inventaire";

/**
 * Actions du gérant au-dessus de la liste (Figma S0) : « Nouvel arrivage » en bouton principal,
 * « Ajouter un article » et « Faire l'inventaire » côte à côte. Jamais montrées au vendeur.
 */
export function StockActions({ shopId }: { shopId: string }) {
  const navigate = useNavigate();
  const go = (segment: string) => () => void navigate(v2Path(shopId, segment));
  return (
    <nav aria-label="Actions du gérant" className="flex flex-col gap-2">
      <Button size="lg" fullWidth icon={CirclePlus} onClick={go(V2_SEGMENTS.stockArrival)}>
        {NEW_ARRIVAL}
      </Button>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" fullWidth icon={Plus} onClick={go(V2_SEGMENTS.stockNewArticle)}>
          {ADD_ARTICLE}
        </Button>
        <Button
          variant="secondary"
          fullWidth
          icon={ClipboardList}
          onClick={go(V2_SEGMENTS.stockInventory)}
        >
          {DO_INVENTORY}
        </Button>
      </div>
    </nav>
  );
}
