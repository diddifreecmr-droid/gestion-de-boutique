import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router";
import { useActiveShop } from "../../app/shopContext";
import { Button, EmptyState } from "../../shared/ui";
import { V2_SEGMENTS, v2Path } from "../shell/v2Paths";
import { createdState } from "./createdArticle";
import { NewArticleForm } from "./NewArticleForm";

export const NEW_ARTICLE_TITLE = "Nouvel article";
/** Le vendeur ne gère pas le catalogue : phrase claire, jamais un formulaire qui échoue. */
export const OWNER_ONLY = "Ajouter un article est réservé au gérant.";

/**
 * « Ajouter un article » (docs/parcours/stock.md, étape 6 ; Figma S6) : le formulaire, puis
 * retour à la liste avec le message « Article enregistré » (étape 6 bis).
 */
export function V2NewArticlePage() {
  const { shopId, role } = useActiveShop();
  const navigate = useNavigate();
  const list = v2Path(shopId, V2_SEGMENTS.stock);
  return (
    <>
      <div className="flex items-center gap-2">
        <Button variant="ghost" icon={ArrowLeft} onClick={() => void navigate(list)}>
          Retour
        </Button>
        <h1 className="m-0 text-title font-bold text-text">{NEW_ARTICLE_TITLE}</h1>
      </div>
      {role === "owner" ? (
        <NewArticleForm
          shopId={shopId}
          onSaved={({ name, reusedFabric }) =>
            void navigate(list, { state: createdState({ name, reusedFabric }) })
          }
        />
      ) : (
        <EmptyState message={OWNER_ONLY} />
      )}
    </>
  );
}
