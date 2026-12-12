import { screen, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { axeViolations } from "../../testing/axe";
import { renderApp } from "../../testing/renderApp";
import { articleButton, NEW_SALE_PATH, preloadSales } from "../../testing/renderSale";
import { BAZIN, textileWorld, WX } from "../../testing/textileSale";

beforeAll(preloadSales);
beforeEach(() => {
  vi.spyOn(window, "print").mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
});

const card = (name: string) => screen.getByRole("region", { name });

/** Carte de ligne Textile selon la maquette Figma « 04 Nouvelle vente » (2026-12-12). */
describe("carte de ligne Textile (design-system § 7.5)", () => {
  it("longueur et prix au mètre côte à côte ; ✕ dans le coin pour retirer ; axe", async () => {
    const { user, container } = renderApp(NEW_SALE_PATH, textileWorld("owner", [WX, BAZIN]).routes);
    await user.click(await articleButton("Wax Fleur de mariage"));
    await user.click(screen.getByRole("button", { name: /Ajouter un article/ }));
    await user.click(await articleButton("Bazin riche"));

    const wax = card("Wax Fleur de mariage");
    const length = within(wax).getByRole("textbox", { name: "Longueur" });
    const price = within(wax).getByLabelText("Prix au mètre");
    expect(length.closest(".grid")).toBe(price.closest(".grid"));
    expect(length.closest(".grid")).toHaveClass("grid-cols-2");

    const remove = within(wax).getByRole("button", { name: "Retirer Wax Fleur de mariage" });
    expect(within(wax).getByRole("heading").parentElement?.parentElement).toContainElement(remove);
    expect(await axeViolations(container)).toEqual([]);
    await user.click(remove);
    expect(screen.queryByRole("region", { name: "Wax Fleur de mariage" })).toBeNull();
    expect(card("Bazin riche")).toBeVisible();
  });
});
