/** Barre du bas de la v2 (Figma « BottomNav ») : mêmes onglets pour le vendeur et le gérant. */
import { Clock, Ellipsis, House, Package, ReceiptText } from "lucide-react";
import type { NavItem } from "../../shared/ui";
import { V2_SEGMENTS, v2Path } from "./v2Paths";

export type V2TabKey = "accueil" | "ventes" | "stock" | "creances" | "plus";

export function v2NavItems(shopId: string): NavItem[] {
  return [
    { key: "accueil", label: "Accueil", icon: House, href: v2Path(shopId) },
    { key: "ventes", label: "Ventes", icon: ReceiptText, href: v2Path(shopId, V2_SEGMENTS.sales) },
    { key: "stock", label: "Stock", icon: Package, href: v2Path(shopId, V2_SEGMENTS.stock) },
    { key: "creances", label: "Créances", icon: Clock, href: v2Path(shopId, V2_SEGMENTS.credit) },
    { key: "plus", label: "Plus", icon: Ellipsis, href: v2Path(shopId, V2_SEGMENTS.more) },
  ];
}

/** Premier segment après `/v2/s/:shopId` → onglet actif (le tableau de bord vit sous « Plus »). */
const TAB_OF_SEGMENT: Readonly<Record<string, V2TabKey>> = {
  "": "accueil",
  ventes: "ventes",
  vente: "ventes",
  stock: "stock",
  creances: "creances",
  plus: "plus",
  "tableau-de-bord": "plus",
};

/** Onglet actif d'une adresse v2 ; `null` pour une adresse inconnue (aucun onglet allumé). */
export function activeV2Tab(pathname: string, shopId: string): V2TabKey | null {
  const root = v2Path(shopId);
  if (!pathname.startsWith(root)) {
    throw new Error(`activeV2Tab : « ${pathname} » n'est pas sous « ${root} »`);
  }
  const segment = pathname.slice(root.length).replace(/^\//, "").split("/")[0] ?? "";
  return TAB_OF_SEGMENT[segment] ?? null;
}
