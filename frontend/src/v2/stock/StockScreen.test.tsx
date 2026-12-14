import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { axeViolations } from "../../testing/axe";
import { apiError, json } from "../../testing/fakeApi";
import { plain } from "../../testing/renderSale";
import { ADD_ARTICLE, DO_INVENTORY, NEW_ARRIVAL } from "./StockActions";
import { matrix, openV2Stock, STOCK, V2_STOCK } from "./stockFixtures";
import { HISTORY } from "./StockRow";
import { V2_PROFILES } from "../profile/v2Profile";
import { noItemMatch, nothingToWatch, stockSearchLabel } from "../profile/v2Words";
import { FILTER_LABEL, NO_ARTICLE, STOCK_FAILED } from "./StockScreen";
import { WATCH_TITLE } from "./StockSections";

const SEARCH_LABEL = stockSearchLabel(V2_PROFILES.textile);
const NO_WATCH = nothingToWatch(V2_PROFILES.textile);
const noMatch = (query: string) => noItemMatch(V2_PROFILES.textile, query);

beforeEach(() => {
  window.localStorage.clear();
});

const main = () => within(screen.getByRole("main"));
const watchList = () => screen.findByRole("list", { name: WATCH_TITLE });
const rowTexts = (list: HTMLElement) =>
  within(list)
    .getAllByRole("listitem")
    .map((row) => plain(row.textContent));
const colorRow = (fabric: string, color: string) =>
  within(screen.getByRole("list", { name: `Couleurs du tissu ${fabric}` })).getByRole("button", {
    name: new RegExp(`^${color}`),
  });

describe("écran Stock v2 du gérant (parcours Stock, Figma S0 / S0 ter)", () => {
  it("actions, recherche, filtre ; « À surveiller » en tête puis tissus → couleurs ; coûts dépliés", async () => {
    const { user, router, container } = openV2Stock("owner");
    expect(rowTexts(await watchList())).toEqual([
      "Popline lourd — Bleu cielRupture",
      "Popline lourd — Kaki1 rouleau + 20 mStock bas",
    ]);
    expect(main().getByRole("button", { name: NEW_ARRIVAL })).toBeVisible();
    expect(main().getByRole("button", { name: ADD_ARTICLE })).toBeVisible();
    expect(main().getByRole("button", { name: DO_INVENTORY })).toBeVisible();
    expect(main().getByLabelText(SEARCH_LABEL)).toBeVisible();
    expect(main().getByRole("radiogroup", { name: FILTER_LABEL })).toBeVisible();

    const headings = main()
      .getAllByRole("heading", { level: 2 })
      .map((heading) => heading.textContent);
    expect(headings).toEqual([WATCH_TITLE, "Djampar", "Popline lourd", "Autres articles"]);
    expect(main().getAllByText("2 couleurs", { selector: "span" })).toHaveLength(2);
    expect(rowTexts(screen.getByRole("list", { name: "Couleurs du tissu Djampar" }))).toEqual([
      "Jaune5 rouleaux",
      "Rouge6 rouleaux + 20 m",
    ]);
    expect(rowTexts(screen.getByRole("list", { name: "Autres articles" }))).toEqual([
      "Bazin riche12 m",
    ]);

    await user.click(colorRow("Djampar", "Rouge"));
    const detail = within(screen.getByRole("list", { name: "Couleurs du tissu Djampar" }));
    expect(plain(detail.getByText("Stock").nextElementSibling?.textContent ?? "")).toBe(
      "6 rouleaux + 20 m (200 m)",
    );
    expect(detail.getByText("Longueur du rouleau").nextElementSibling).toHaveTextContent("30 m");
    expect(detail.getByText("Prix de vente").nextElementSibling).toHaveTextContent("1 500 FCFA/m");
    expect(detail.getByText("Coût moyen").nextElementSibling).toHaveTextContent("1 050 FCFA/m");
    expect(detail.getByRole("button", { name: HISTORY })).toBeVisible();
    expect(await axeViolations(container)).toEqual([]);

    await user.click(main().getByRole("button", { name: ADD_ARTICLE }));
    expect(router.state.location.pathname).toBe(`${V2_STOCK}/nouvel-article`);
    await router.navigate(V2_STOCK);
    await user.click(await main().findByRole("button", { name: NEW_ARRIVAL }));
    expect(router.state.location.pathname).toBe(`${V2_STOCK}/arrivage`);
    await router.navigate(V2_STOCK);
    await user.click(await main().findByRole("button", { name: DO_INVENTORY }));
    expect(router.state.location.pathname).toBe(`${V2_STOCK}/inventaire`);
  });

  it("recherche pendant la frappe et filtre « Rupture » ; sans résultat, une phrase", async () => {
    const { user } = openV2Stock("owner");
    await watchList();
    await user.type(main().getByLabelText(SEARCH_LABEL), "kaki");
    expect(screen.queryByRole("list", { name: WATCH_TITLE })).toBeNull();
    expect(
      main()
        .getAllByRole("heading", { level: 2 })
        .map((h) => h.textContent),
    ).toEqual(["Popline lourd"]);
    expect(main().getByText("1 couleur", { selector: "span" })).toBeVisible();
    await user.clear(main().getByLabelText(SEARCH_LABEL));
    await user.click(main().getByRole("radio", { name: "Rupture" }));
    expect(rowTexts(screen.getByRole("list", { name: "Couleurs du tissu Popline lourd" }))).toEqual(
      ["Bleu cielRupture"],
    );
    await user.click(main().getByRole("radio", { name: "Tous" }));
    await user.type(main().getByLabelText(SEARCH_LABEL), "velours");
    expect(main().getByText(noMatch("velours"))).toBeVisible();
  });

  it("rien à surveiller : une phrase ; aucun article : une phrase", async () => {
    const { unmount } = openV2Stock("owner", {
      [STOCK]: json(200, matrix("owner", [{ name: "Bazin riche", status: "ok", total: "12.000" }])),
    });
    expect(await screen.findByText(NO_WATCH)).toBeVisible();
    unmount();
    openV2Stock("owner", { [STOCK]: json(200, matrix("owner", [])) });
    expect(await screen.findByText(NO_ARTICLE)).toBeVisible();
  });

  it("stock refusé : message annoncé (role=alert) et « Réessayer » relit le serveur", async () => {
    const { user, fake } = openV2Stock("owner", {
      [STOCK]: apiError(500, "INTERNAL", "Panne du stock"),
    });
    const message = await screen.findByText(`${STOCK_FAILED} : Panne du stock`);
    const alert = message.closest("[role='alert']");
    if (alert === null) throw new Error("Le message d'erreur n'est pas annoncé (role=alert)");
    const before = fake.count(STOCK);
    await user.click(within(alert as HTMLElement).getByRole("button", { name: "Réessayer" }));
    await vi.waitFor(() => {
      expect(fake.count(STOCK)).toBeGreaterThan(before);
    });
  });
});

describe("écran Stock v2 du vendeur (parcours Stock, Figma S0 bis)", () => {
  it("même liste et quantités, recherche seule : ni boutons, ni filtre, ni coûts", async () => {
    const { user, container } = openV2Stock("seller");
    expect(rowTexts(await watchList())).toEqual([
      "Popline lourd — Bleu cielRupture",
      "Popline lourd — Kaki1 rouleau + 20 mStock bas",
    ]);
    expect(main().queryByRole("button", { name: NEW_ARRIVAL })).toBeNull();
    expect(main().queryByRole("button", { name: ADD_ARTICLE })).toBeNull();
    expect(main().queryByRole("button", { name: DO_INVENTORY })).toBeNull();
    expect(main().queryByRole("radiogroup")).toBeNull();
    expect(main().getByLabelText(SEARCH_LABEL)).toBeVisible();

    await user.click(colorRow("Djampar", "Rouge"));
    const detail = within(screen.getByRole("list", { name: "Couleurs du tissu Djampar" }));
    expect(detail.getByText("Prix de vente").nextElementSibling).toHaveTextContent("1 500 FCFA/m");
    expect(detail.queryByText("Coût moyen")).toBeNull();
    expect(detail.queryByRole("button", { name: HISTORY })).toBeNull();
    expect(screen.getByRole("main").textContent).not.toMatch(/coût|CMP|marge|bénéfice/i);
    expect(await axeViolations(container)).toEqual([]);
  });
});
