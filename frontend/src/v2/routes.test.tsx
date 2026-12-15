import { describe, expect, it } from "vitest";
import { APP_PROFILES } from "../../config/app-profile";
import { v2RoutesFor } from "./routes";

const childPaths = (profile: Parameters<typeof v2RoutesFor>[0]) =>
  v2RoutesFor(profile).flatMap((route) => [
    route.path,
    ...(route.children ?? []).map((child) => (child.index === true ? "(index)" : child.path)),
  ]);

const EXPECTED = [
  // Adresse courte à partager, puis choix de la boutique (plusieurs boutiques).
  "/v2",
  "/v2/boutiques",
  "/v2/s/:shopId",
  "(index)",
  "ventes",
  "vente/nouvelle",
  "stock",
  "stock/arrivage",
  "stock/inventaire",
  "stock/nouvel-article",
  "creances",
  "plus",
  "tableau-de-bord",
];

describe("routes v2 selon le profil du build", () => {
  it("mode générique (dev, tests) : routes v2 présentes", () => {
    expect(childPaths(null)).toEqual(EXPECTED);
  });

  it("build textile : routes v2 présentes", () => {
    expect(childPaths(APP_PROFILES.textile)).toEqual(EXPECTED);
  });

  it("build prêt-à-porter : routes v2 présentes (mêmes écrans, à côté de la v1)", () => {
    expect(childPaths(APP_PROFILES.apparel)).toEqual(EXPECTED);
  });

  it("build motos : routes v2 présentes (mêmes écrans, à côté de la v1)", () => {
    expect(childPaths(APP_PROFILES.motos)).toEqual(EXPECTED);
  });
});
