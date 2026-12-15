import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { APP_PROFILES, brandAsset } from "../../../config/app-profile";
import { AuthScreen } from "./AuthScreen";

describe("écran de connexion — logo de l'application", () => {
  it.each([
    ["textile", "Bagalaf Business — Textile et pagnes"],
    ["apparel", "Bagalaf Business — Prêt-à-porter"],
    ["motos", "Aladji Aminou — Vente et services"],
  ] as const)("app %s : son logo en tête, nommé pour les lecteurs d'écran", (code, name) => {
    render(
      <AuthScreen title="Connexion" profile={APP_PROFILES[code]}>
        <p>formulaire</p>
      </AuthScreen>,
    );
    expect(screen.getByRole("img", { name })).toHaveAttribute("src", `/brand/${code}/logo.webp`);
  });

  it("mode générique (dev, tests) : pas de logo de marque", () => {
    render(
      <AuthScreen title="Connexion" profile={null}>
        <p>formulaire</p>
      </AuthScreen>,
    );
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("fichier de marque invalide : refusé", () => {
    expect(() => brandAsset("textile", "../secret")).toThrow("Fichier de marque invalide");
  });
});
