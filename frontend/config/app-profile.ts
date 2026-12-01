export const APP_PROFILE_CODES = ["motos", "apparel", "textile"] as const;
export type AppProfileCode = (typeof APP_PROFILE_CODES)[number];

export interface AppProfileDefinition {
  readonly code: AppProfileCode;
  readonly label: string;
  readonly shortLabel: string;
  readonly description: string;
  readonly themeColor: string;
}

export const APP_PROFILES: Readonly<Record<AppProfileCode, AppProfileDefinition>> = {
  motos: {
    themeColor: "#0B5D7A",
    code: "motos",
    label: "Motos et camions",
    shortLabel: "Motos",
    description: "Stock, achats, ventes et transport pour une boutique de motos.",
  },
  apparel: {
    themeColor: "#6D3FA0",
    code: "apparel",
    label: "Prêt-à-porter",
    shortLabel: "Prêt-à-porter",
    description: "Articles, ventes et stock pour une boutique de prêt-à-porter.",
  },
  textile: {
    themeColor: "#A34A2D",
    code: "textile",
    label: "Textile",
    shortLabel: "Textile",
    description: "Tissus, rouleaux, ventes au mètre et stock textile.",
  },
};

export function appProfileFromCode(value: string | undefined): AppProfileDefinition | null {
  if (value === undefined || value.trim() === "") return null;
  const code = value.trim().toLowerCase();
  if (!Object.hasOwn(APP_PROFILES, code)) {
    throw new Error(
      `Profil d'application inconnu : « ${value} » (attendu ${APP_PROFILE_CODES.join(", ")})`,
    );
  }
  return APP_PROFILES[code as AppProfileCode];
}
