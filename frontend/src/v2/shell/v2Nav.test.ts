import { describe, expect, it } from "vitest";
import { activeV2Tab, v2NavItems } from "./v2Nav";
import { v2Path } from "./v2Paths";

const SHOP = "s1";

describe("barre du bas v2", () => {
  it("cinq onglets vers les adresses v2", () => {
    expect(v2NavItems(SHOP).map((item) => [item.label, item.href])).toEqual([
      ["Accueil", "/v2/s/s1"],
      ["Ventes", "/v2/s/s1/ventes"],
      ["Stock", "/v2/s/s1/stock"],
      ["Créances", "/v2/s/s1/creances"],
      ["Plus", "/v2/s/s1/plus"],
    ]);
  });

  it.each([
    ["/v2/s/s1", "accueil"],
    ["/v2/s/s1/", "accueil"],
    ["/v2/s/s1/vente/nouvelle", "ventes"],
    ["/v2/s/s1/stock", "stock"],
    ["/v2/s/s1/tableau-de-bord", "plus"],
    ["/v2/s/s1/inconnu", null],
  ])("%s → %s", (pathname, tab) => {
    expect(activeV2Tab(pathname, SHOP)).toBe(tab);
  });

  it("adresse hors de la boutique : erreur explicite", () => {
    expect(() => activeV2Tab("/s/s1", SHOP)).toThrow(/n'est pas sous/);
  });

  it("boutique vide : erreur explicite", () => {
    expect(() => v2Path(" ")).toThrow(/shopId vide/);
  });
});
