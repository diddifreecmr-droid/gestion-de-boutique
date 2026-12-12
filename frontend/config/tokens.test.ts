// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readToken, readTokenFromFile, resolveColor, resolveColorFromFile } from "./tokens";

describe("resolveColor (manifest et theme-color, design-system § 9.3)", () => {
  it("résout les couleurs de tokens.css, par profil", () => {
    expect(resolveColorFromFile("--color-primary")).toBe("#0B5D7A");
    expect(resolveColorFromFile("--color-bg")).toBe("#F6F7F9");
    expect(resolveColorFromFile("--color-bg", "motos")).toBe("#F6F7F9");
    expect(resolveColorFromFile("--color-bg", "textile")).toBe("#F7F3F0");
    expect(resolveColorFromFile("--color-primary", "apparel")).toBe("#6D3FA0");
    expect(resolveColorFromFile("--color-on-primary", "textile")).toBe("#FFFFFF");
  });

  it("échoue sur une couleur qu'il ne sait pas résoudre", () => {
    expect(() => resolveColor("--c: red;", "--c")).toThrow("couleur non résolue");
    const css =
      '--c: var(--app-profile-c, #000000);\n:root[data-app-profile="x"] { --app-profile-c: blue; }';
    expect(() => resolveColor(css, "--c", "x")).toThrow("« blue »");
  });
});

describe("readToken", () => {
  it("lit un token brut dans tokens.css", () => {
    expect(readTokenFromFile("--color-on-primary")).toBe("#FFFFFF");
    expect(readTokenFromFile("--color-bg")).toBe("var(--app-profile-bg, #F6F7F9)");
  });

  it("échoue si le token est absent", () => {
    expect(() => readToken("--a: 1;", "--color-primary")).toThrow("0 définition(s)");
  });

  it("échoue si le token est défini deux fois", () => {
    expect(() => readToken("--x: 1;\n--x: 2;", "--x")).toThrow("2 définition(s)");
  });

  it("refuse un nom invalide", () => {
    expect(() => readToken("", "color")).toThrow("Nom de token invalide");
  });
});
