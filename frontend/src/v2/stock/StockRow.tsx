import { History } from "lucide-react";
import { useNavigate } from "react-router";
import { useActivePieceWords } from "../../core/profile/activeProfile";
import type { PieceWords } from "../../core/profile/pieceWords";
import { Facts, type Fact } from "../../features/stock/Facts";
import { quantityText } from "../../features/stock/quantities";
import { ID_PARAM, stockViewPath, VIEW } from "../../features/stock/stockNav";
import { basePriceOf, costsOf, type StockLine } from "../../features/stock/stockView";
import { Badge, Button, ListCardDetailRow } from "../../shared/ui";
import { amountText } from "../profile/amounts";
import { useV2Profile } from "../profile/v2ProfileContext";
import { rollLengthOf } from "./stockLines";
import {
  LOW_STOCK,
  moneyOr,
  NOT_COMPUTABLE,
  NOT_SET,
  OUT_OF_STOCK,
  stockQuantity,
} from "./stockText";

export const HISTORY = "Voir l'historique";

/**
 * Pastille de la ligne (Figma « ListRow ») : « Rupture » en danger ; sinon la quantité, en
 * warning sous le seuil (le mot « Stock bas » est lu, la couleur ne suffit jamais, P7).
 */
function QuantityBadge({ line, quantity }: { line: StockLine; quantity: string }) {
  if (line.status === "out") return <Badge status="danger">{OUT_OF_STOCK}</Badge>;
  if (line.status === "low") {
    return (
      <>
        <Badge status="warning">{quantity}</Badge>
        <span className="sr-only">{LOW_STOCK}</span>
      </>
    );
  }
  return <Badge status="success">{quantity}</Badge>;
}

/** Stock d'un lieu à la fois (Motos) : « Garoua : 3 motos », « Garoua-Boulaï : 12 motos »… */
function placeFacts(line: StockLine): Fact[] {
  const ordered = [...line.places].sort((a, b) => Number(b.pointOfSale) - Number(a.pointOfSale));
  return ordered.map((place) => ({
    label: `Stock à ${place.name}`,
    value: amountText(place.sellable, line.unit),
  }));
}

/**
 * Détail déplié (étape 0 ter) : stock (Motos : celui de chaque lieu), longueur du rouleau, prix
 * de vente ; coût moyen du gérant.
 */
function detailFacts(line: StockLine, words: PieceWords, owner: boolean, byPlace: boolean): Fact[] {
  const total = quantityText(line.total, line.unit);
  const facts: Fact[] = byPlace
    ? placeFacts(line)
    : [
        {
          label: "Stock",
          value: line.rolls === null ? total : `${stockQuantity(line, words)} (${total})`,
        },
      ];
  const rollLength = rollLengthOf(line);
  if (rollLength !== null) {
    facts.push({ label: `Longueur ${words.of}`, value: quantityText(rollLength, line.unit) });
  }
  const basePrice = basePriceOf(line);
  if (basePrice !== undefined) {
    facts.push({ label: "Prix de vente", value: moneyOr(basePrice, line.unit, NOT_SET) });
  }
  const costs = costsOf(line);
  // Défense en profondeur : la vue du vendeur n'a aucun coût, et on ne l'affiche qu'au gérant.
  if (owner && costs !== null) {
    facts.push({ label: "Coût moyen", value: moneyOr(costs.wac, line.unit, NOT_COMPUTABLE) });
  }
  return facts;
}

export interface StockRowProps {
  line: StockLine;
  /** Texte de la ligne : la couleur sous son tissu, le nom entier dans « À surveiller ». */
  title: string;
  owner: boolean;
  shopId: string;
}

/** Une couleur de tissu : nom, pastille avec la quantité ; un appui déplie le détail sur place. */
export function StockRow({ line, title, owner, shopId }: StockRowProps) {
  const words = useActivePieceWords();
  const { stockByLocation } = useV2Profile();
  const navigate = useNavigate();
  const quantity = stockQuantity(line, words);
  // Historique (gérant) : l'écran existant, en attendant son équivalent v2.
  const history = `${stockViewPath(shopId, VIEW.movements)}&${ID_PARAM}=${line.articleId}`;
  return (
    <ListCardDetailRow title={title} badge={<QuantityBadge line={line} quantity={quantity} />}>
      <Facts facts={detailFacts(line, words, owner, stockByLocation)} />
      {owner && (
        <Button variant="secondary" fullWidth icon={History} onClick={() => void navigate(history)}>
          {HISTORY}
        </Button>
      )}
    </ListCardDetailRow>
  );
}
