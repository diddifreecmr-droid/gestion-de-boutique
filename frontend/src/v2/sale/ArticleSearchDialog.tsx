import { useId, useRef, useState } from "react";
import { RotateCw, WifiOff, X } from "lucide-react";
import type { CatalogArticle } from "../../core/gateways/catalogContract";
import { useGateways } from "../../core/gateways/gateways";
import { SEARCH_LIMIT } from "../../features/sales/ArticlePicker";
import { articleTitle } from "../../features/sales/articleTitle";
import { meterStock, unitStock } from "../../features/sales/draft";
import { statusOf } from "../../features/sales/saleStock";
import { StockStatusBadge } from "../../features/sales/StockStatusBadge";
import { metersText } from "../../features/sales/textile";
import { useLookup } from "../../features/sales/useLookup";
import {
  Button,
  EmptyState,
  IconButton,
  ListCard,
  ListCardRow,
  SearchField,
  Skeleton,
} from "../../shared/ui";
import { useFocusTrap } from "../../shared/ui/useFocusTrap";
import { countAmount, type CountNoun } from "../profile/amounts";
import { useV2Profile } from "../profile/v2ProfileContext";
import { SectionHeader } from "../ui/SectionHeader";
import { useDebounced } from "../ui/useDebounced";
import { foundCount, noMatch } from "./saleText";
import { soldOut } from "./vehicleLine";

export const SEARCH_TITLE = "Ajouter un article";
export const SEARCH_LABEL = "Nom ou référence de l'article";
export const SEARCH_OFFLINE = "Connexion nécessaire pour chercher un article.";
/** Nom accessible de la dernière ligne « Nouveau tissu ? … » (arrivage). */
export const CREATE_LABEL = "Nouveau tissu";
/** Pause avant d'interroger le serveur pendant la frappe (étape 2, ~0,3 s). */
export const SEARCH_DELAY_MS = 300;

/**
 * Stock du lieu (gérant : « Stock à Boutique : 54,9 m », « … : 105 pièces » à l'unité,
 * « Stock à Garoua : 3 motos ») ; sans chiffre, la pastille seule. `taken` : motos du modèle
 * déjà dans la vente (Motos), retirées du chiffre.
 */
function stockOf(article: CatalogArticle, locationName: string, noun: CountNoun, taken: number) {
  if (article.available === null) {
    return { badge: <StockStatusBadge status={statusOf(article, true)} /> };
  }
  const unit = article.sale_mode === "unit";
  const stock = unit ? unitStock(article) - taken : meterStock(article);
  const amount = unit ? countAmount(String(stock), noun) : metersText(stock);
  const subtitle = `Stock à ${locationName} : ${amount}`;
  return stock > 0 ? { subtitle } : { subtitle, badge: <StockStatusBadge status="out" /> };
}

export interface ArticleSearchDialogProps {
  shopId: string;
  locationId: string;
  locationName: string;
  /** Articles déjà dans la vente : non proposés (étape 4). */
  excluded: readonly string[];
  /**
   * Motos (une par ligne) : motos déjà dans la vente par modèle. Le modèle reste proposé, son
   * stock en est diminué ; en « Rupture » (plus aucune moto ici), il ne peut pas être ajouté.
   */
  taken?: ReadonlyMap<string, number>;
  onPick: (article: CatalogArticle) => void;
  onClose: () => void;
  /** Titre de la fenêtre (« Ajouter un tissu » pour l'arrivage) ; « Ajouter un article » sinon. */
  title?: string;
  /**
   * Dernière ligne « Nouveau tissu ? Créer la fiche « … » » (parcours Stock, étapes 2 et 2 bis),
   * proposée dès qu'un texte est tapé et la recherche servie, même sans résultat.
   */
  onCreate?: { label: (query: string) => string; run: (query: string) => void };
}

/**
 * Fenêtre « Ajouter un article » (étapes 1, 2, 2 bis) : seulement la barre de recherche, champ
 * actif ; résultats pendant la frappe, 8 au plus ; une rupture reste proposée avec sa pastille
 * (Motos : visible mais pas de vente sans stock, la ligne ne s'ajoute pas).
 * Modale ARIA : focus piégé, Échap et ✕ ferment, focus rendu à la fermeture.
 */
export function ArticleSearchDialog(props: ArticleSearchDialogProps) {
  const { shopId, locationId, locationName, excluded, taken, onPick, onClose, onCreate } = props;
  const { counted } = useV2Profile();
  const title = props.title ?? SEARCH_TITLE;
  const { catalog } = useGateways();
  const titleId = useId();
  const fieldId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [attempt, setAttempt] = useState(0);
  const settled = useDebounced(query, SEARCH_DELAY_MS);
  const typed = settled.trim() !== "";
  const lookup = useLookup(`${String(attempt)}:${typed ? settled : ""}`, () =>
    typed
      ? catalog.searchArticles(shopId, {
          location_id: locationId,
          query: settled,
          limit: SEARCH_LIMIT,
        })
      : Promise.resolve({ items: [] }),
  );
  const onKeyDown = useFocusTrap(panelRef, true, onClose, fieldId);
  const items =
    lookup.status === "ready" ? lookup.value.items.filter((a) => !excluded.includes(a.id)) : [];

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-text/50 sm:items-center sm:p-4">
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className="safe-bottom-4 flex max-h-screen w-full max-w-150 flex-col gap-4 overflow-y-auto rounded-t-lg bg-bg px-4 pt-4 shadow-sheet sm:rounded-lg"
      >
        <div className="flex items-center gap-4">
          <h2 id={titleId} className="m-0 min-w-0 flex-1 text-title-sm font-semibold text-text">
            {title}
          </h2>
          <IconButton label="Fermer la recherche" icon={X} onClick={onClose} />
        </div>
        <SearchField id={fieldId} label={SEARCH_LABEL} value={query} onChange={setQuery} />
        {typed && lookup.status === "loading" && (
          <Skeleton lines={3} label="Recherche des articles…" />
        )}
        {lookup.status === "offline" && (
          <EmptyState
            icon={WifiOff}
            message={SEARCH_OFFLINE}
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
        {typed && lookup.status === "ready" && items.length === 0 && (
          <EmptyState message={noMatch(settled)} />
        )}
        {typed && items.length > 0 && (
          <>
            <SectionHeader title={foundCount(items.length)} />
            <ListCard label="Articles trouvés">
              {items.map((article) => (
                <ListCardRow
                  key={article.id}
                  title={articleTitle(article.name)}
                  {...stockOf(article, locationName, counted, taken?.get(article.id) ?? 0)}
                  {...(article.base_price === null ? {} : { amount: article.base_price })}
                  {...(taken !== undefined && soldOut(article, taken.get(article.id) ?? 0)
                    ? {}
                    : {
                        onOpen: () => {
                          onPick(article);
                        },
                      })}
                />
              ))}
            </ListCard>
          </>
        )}
        {typed && lookup.status === "ready" && onCreate !== undefined && (
          <ListCard label={CREATE_LABEL}>
            <ListCardRow
              title={onCreate.label(settled)}
              onOpen={() => {
                onCreate.run(settled);
              }}
            />
          </ListCard>
        )}
      </div>
    </div>
  );
}
