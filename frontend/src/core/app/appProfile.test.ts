import { describe, expect, it } from "vitest";
import { APP_PROFILES, appProfileFromCode } from "../../../config/app-profile";
import { isCompatibleShopProfile } from "./appProfile";

describe("identité d'application", () => {
  it("décrit les trois applications locales", () => {
    expect(Object.keys(APP_PROFILES)).toEqual(["motos", "apparel", "textile"]);
    expect(APP_PROFILES.textile.label).toBe("Textile");
  });

  it("refuse une identité de build inconnue", () => {
    expect(() => appProfileFromCode("chaussures")).toThrow("Profil d'application inconnu");
  });

  it("autorise le mode générique et bloque les autres profils en mode spécialisé", () => {
    expect(isCompatibleShopProfile("motos", null)).toBe(true);
    expect(isCompatibleShopProfile("motos", APP_PROFILES.motos)).toBe(true);
    expect(isCompatibleShopProfile("textile", APP_PROFILES.motos)).toBe(false);
  });
});
