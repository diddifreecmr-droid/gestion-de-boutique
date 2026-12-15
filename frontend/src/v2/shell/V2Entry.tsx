import { Navigate } from "react-router";
import { useSignedIn } from "../../core/services/servicesContext";
import { ShopPicker } from "../../app/ShopPicker";
import { v2Path } from "./v2Paths";

/** Adresse courte de la nouvelle interface : `/v2` (à partager telle quelle). */
export const V2_ENTRY_PATH = "/v2";
/** Choix de la boutique quand le compte en a plusieurs, côté v2. */
export const V2_SHOP_PICKER_PATH = "/v2/boutiques";

/**
 * `/v2` : la connexion se fait sur l'écran habituel (la garde de session garde l'adresse
 * demandée), puis on arrive dans la v2 de sa boutique, ou sur le choix de la boutique s'il y
 * en a plusieurs. Sans boutique (ou administrateur plateforme) : l'accueil habituel le dit.
 */
export function V2Entry() {
  const me = useSignedIn();
  const [first, ...others] = me.shops;
  if (me.isPlatformAdmin || first === undefined) return <Navigate to="/" replace />;
  return <Navigate to={others.length === 0 ? v2Path(first.shopId) : V2_SHOP_PICKER_PATH} replace />;
}

/** Liste des boutiques du compte ; chaque boutique ouvre sa v2. */
export function V2ShopPicker() {
  return <ShopPicker pathFor={(shopId) => v2Path(shopId)} />;
}
