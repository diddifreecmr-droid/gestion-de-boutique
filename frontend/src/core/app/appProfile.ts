import {
  APP_PROFILE_CODES,
  appProfileFromCode,
  type AppProfileCode,
  type AppProfileDefinition,
} from "../../../config/app-profile";

/** Profil fixé au build ; null conserve le mode générique utilisé par les tests et le dev. */
export const configuredAppProfile: AppProfileDefinition | null = appProfileFromCode(
  import.meta.env.VITE_APP_PROFILE ??
    (APP_PROFILE_CODES.includes(import.meta.env.MODE as AppProfileCode)
      ? import.meta.env.MODE
      : undefined),
);

export function isCompatibleShopProfile(
  shopProfileCode: string,
  appProfile: AppProfileDefinition | null = configuredAppProfile,
): boolean {
  return appProfile === null || shopProfileCode === appProfile.code;
}

export function appProfileCode(): AppProfileCode | null {
  return configuredAppProfile?.code ?? null;
}
