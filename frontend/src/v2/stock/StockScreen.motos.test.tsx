import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { ownerArticle } from "../../testing/catalog";
import { json, type Reply } from "../../testing/fakeApi";
import { renderApp } from "../../testing/renderApp";
import { plain } from "../../testing/renderSale";
import { saleServer, type SaleRole } from "../../testing/salesServer";
import { V2_PROFILES } from "../profile/v2Profile";
import { inventoryVocab } from "./inventory/inventoryVocab";
import { BRAND_REQUIRED, MODEL_REQUIRED, MOTO_PRICE_REQUIRED } from "./motoArticle";
import { SAVE_LABEL } from "./NewArticleForm";
import { ALL_PLACES_TITLE, PLACE_LABEL } from "./PlaceStock";
import { API, V2_STOCK } from "./stockFixtures";
import { CREATED_TITLE } from "./StockScreen";

beforeEach(() => {
  window.localStorage.clear();
});

const ARTICLES = `POST ${API}/articles`;

/** Stock v2 sur le faux serveur Motos : Garoua, Ngaoundéré, Dépôt Garoua-Boulaï (8 modèles). */
function openMotosStock(role: SaleRole, extra: Record<string, Reply> = {}, path = V2_STOCK) {
  const server = saleServer(role, extra);
  return renderApp(path, server.routes);
}

const main = () => within(screen.getByRole("main"));
const listOf = (title: string) => within(screen.getByRole("list", { name: title }));
const rowText = (title: string, name: string) =>
  plain(listOf(title).getByRole("button", { name: new RegExp(name) }).textContent);

describe("Stock v2 — Motos (motos.md « Stock » ; Figma variantes par lieu)", () => {
  it("lieu par lieu : Garoua d'office, liste à plat en motos, rupture, puis Boulaï et Tous", async () => {
    const { user } = openMotosStock("owner");
    const places = await screen.findByRole("radiogroup", { name: PLACE_LABEL });
    const chips = within(places)
      .getAllByRole("radio")
      .map((chip) => chip.textContent);
    expect(chips).toEqual(["Garoua", "Ngaoundéré", "Dépôt Garoua-Boulaï", "Tous"]);
    expect(within(places).getByRole("radio", { name: "Garoua" })).toBeChecked();

    const garoua = "Articles à Garoua";
    expect(main().getByRole("heading", { name: garoua })).toBeVisible();
    expect(main().getByText("8 modèles")).toBeVisible();
    expect(rowText(garoua, "Haojue HJ125-8")).toContain("4 motos");
    expect(rowText(garoua, "Haojue DK150")).toContain("Rupture");
    // Ni titres de marque, ni filtre « Stock bas / Rupture » : la recherche seule (motos.md).
    expect(main().queryByRole("region", { name: "Haojue" })).toBeNull();
    expect(main().queryByRole("radio", { name: /Stock bas/ })).toBeNull();
    expect(main().getByLabelText(/Rechercher/)).toBeVisible();

    await user.click(within(places).getByRole("radio", { name: "Dépôt Garoua-Boulaï" }));
    const boulai = "Articles à Dépôt Garoua-Boulaï";
    expect(rowText(boulai, "Haojue HJ125-8")).toContain("12 motos");
    expect(rowText(boulai, "Haojue DK150")).toContain("Rupture");

    await user.click(within(places).getByRole("radio", { name: "Tous" }));
    expect(rowText(ALL_PLACES_TITLE, "Haojue HJ125-8")).toContain("22 motos");
    expect(rowText(ALL_PLACES_TITLE, "Haojue DK150")).toContain("2 motos");
    expect(document.documentElement.dataset["appProfile"]).toBe("motos");
  });

  it("détail d'un modèle : le stock de chaque lieu ; recherche par nom", async () => {
    const { user } = openMotosStock("seller");
    const garoua = "Articles à Garoua";
    await screen.findByRole("heading", { name: garoua });
    await user.click(listOf(garoua).getByRole("button", { name: /Haojue HJ125-8/ }));
    const detail = plain(
      listOf(garoua).getByText("Stock à Garoua").closest("dl")?.textContent ?? "",
    );
    expect(detail).toContain("Stock à Garoua4 motos");
    expect(detail).toContain("Stock à Ngaoundéré6 motos");
    expect(detail).toContain("Stock à Dépôt Garoua-Boulaï12 motos");
    expect(detail).toContain("780 000 FCFA/moto");
    expect(detail).not.toContain("Coût");

    await user.type(main().getByLabelText(/Rechercher/), "nanfang");
    const names = listOf(garoua)
      .getAllByRole("button")
      .map((row) => plain(row.textContent));
    expect(names).toHaveLength(2);
    expect(names.every((name) => name.startsWith("Nanfang"))).toBe(true);
    expect(main().getByText("2 modèles")).toBeVisible();
  });

  it("« Ajouter un article » : marque, modèle, cylindrée facultative, prix ; sans catégorie", async () => {
    const created = ownerArticle({
      id: "art-haojue-ds150",
      display_name: "Haojue DS150",
      brand: "Haojue",
      model: "DS150",
      stock_unit: "UNIT",
      base_price: 950_000,
      last_cost: null,
      wac: null,
    });
    const { user, fake } = openMotosStock(
      "owner",
      { [ARTICLES]: json(201, created) },
      `${V2_STOCK}/nouvel-article`,
    );
    const form = within(await screen.findByRole("form", { name: "Nouvel article" }));
    expect(form.queryByLabelText(/Catégorie/)).toBeNull();
    expect(form.queryByLabelText(/Coût|Alerte|Longueur/)).toBeNull();
    await user.click(form.getByRole("button", { name: SAVE_LABEL }));
    expect(form.getByText(BRAND_REQUIRED)).toBeVisible();
    expect(form.getByText(MODEL_REQUIRED)).toBeVisible();
    expect(form.getByText(MOTO_PRICE_REQUIRED)).toBeVisible();
    await user.type(form.getByLabelText("Marque"), "Haojue");
    await user.type(form.getByLabelText("Modèle"), "DS150");
    await user.type(form.getByLabelText(/^Cylindrée/), "150");
    await user.type(form.getByLabelText(/^Prix de vente/), "950000");
    await user.click(form.getByRole("button", { name: SAVE_LABEL }));
    expect(await screen.findByText(`${CREATED_TITLE} : Haojue DS150`)).toBeVisible();
    const call = fake.calls.find((one) => `${one.method} ${one.url}`.startsWith(ARTICLES));
    expect(call?.body).toEqual({
      fields: { brand: "Haojue", model: "DS150", engine_cc: 150 },
      base_price: 950000,
    });
  });

  it("inventaire compté en motos, liste à plat « Modèles à compter »", () => {
    const vocab = inventoryVocab(V2_PROFILES.motos);
    expect(vocab.countUnit).toBe("motos");
    expect(vocab.countLabel("Haojue HJ125-8")).toBe("Haojue HJ125-8 : motos");
    expect(vocab.looseTitle).toBe("Modèles à compter");
    expect(inventoryVocab(V2_PROFILES.apparel).looseTitle).toBe("Autres articles");
  });
});
