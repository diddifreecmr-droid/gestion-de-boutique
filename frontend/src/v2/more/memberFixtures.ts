/** Membres et lieux de « Mode Maroua » pour les écrans Vendeurs v2 (tests seulement). */
import { SHOP_A } from "../../testing/fakeApi";
import { location, member } from "../../testing/shopSettingsApi";

export const LOCATIONS_URL = `GET /api/v1/shops/${SHOP_A}/locations`;
/** Lieu unique de « Mode Maroua » (point de vente) ; `SECOND_STORE` en ajoute un second. */
export const STORE = location({ id: "loc-maroua", name: "Boutique", city: "Maroua" });
export const SECOND_STORE = location({ id: "loc-garoua", name: "Marché Garoua", city: "Garoua" });

const OWNER_ID = "01890a5d-ac96-774b-bcce-b302099a8000";
const SELLER_ID = "01890a5d-ac96-774b-bcce-b302099a8010";
export const OWNER = member({
  user_id: OWNER_ID,
  name: "Aïssatou Bello",
  phone: "+237677001122",
  role: "owner",
});
export const ISSA = member({
  user_id: SELLER_ID,
  name: "Issa",
  phone: "+237690000009",
  version: 4,
});
