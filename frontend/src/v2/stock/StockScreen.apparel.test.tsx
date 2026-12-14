import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { apparelShop, type ShopRole } from "../../testing/apparelShop";
import { ownerArticle } from "../../testing/catalog";
import { json } from "../../testing/fakeApi";
import { renderApp } from "../../testing/renderApp";
import { plain } from "../../testing/renderSale";
import { COLUMNS, stockRow } from "../../testing/stock";
import { V2_PROFILES } from "../profile/v2Profile";
import { stockSearchLabel } from "../profile/v2Words";
import { ITEM_REQUIRED, PIECE_PRICE_REQUIRED } from "./apparelArticle";
import { SAVE_LABEL } from "./NewArticleForm";
import { API, STOCK, V2_STOCK } from "./stockFixtures";
import { CREATED_TITLE } from "./StockScreen";

beforeEach(() => {
  window.localStorage.clear();
});

const ARTICLES = `POST ${API}/articles`;

function pieceRow(role: ShopRole, name: string, total: string, status: "ok" | "low" | "out") {
  return stockRow(role, {
    article_id: `art-${name}`,
    display_name: name,
    stock_unit: "PIECE",
    stock_status: status,
    total,
    base_price: 1_500,
    ...(role === "owner" ? { last_cost: 1_050, wac: 1_050, wac_value: 63_000 } : {}),
  });
}

const ROWS = (role: ShopRole) => ({
  locations: COLUMNS,
  items: [
    pieceRow(role, "Jupe plissée — Jaune", "60.000", "ok"),
    pieceRow(role, "Jupe plissée — Rouge", "92.000", "ok"),
    pieceRow(role, "Pantalon chino — Bleu", "0.000", "out"),
  ],
});

function openApparelStock(role: ShopRole, extra = {}, path = V2_STOCK) {
  const routes = apparelShop("apparel", role);
  Object.assign(routes, { [STOCK]: json(200, ROWS(role)) }, extra);
  return renderApp(path, routes);
}

const main = () => within(screen.getByRole("main"));

describe("Stock v2 — Prêt-à-porter (pret-a-porter.md)", () => {
  it("quantités en pièces, articles → références, détail à la pièce, thème violet", async () => {
    const { user } = openApparelStock("owner");
    const jupe = await screen.findByRole("region", { name: "Jupe plissée" });
    expect(within(jupe).getByText("2 références")).toBeVisible();
    expect(main().getByLabelText(stockSearchLabel(V2_PROFILES.apparel))).toBeVisible();
    const jaune = within(jupe).getByRole("button", { name: /Jaune/ });
    expect(plain(jaune.textContent)).toContain("60 pièces");
    await user.click(jaune);
    expect(plain(within(jupe).getByText("1 500 FCFA/pièce").textContent)).toBe("1 500 FCFA/pièce");
    expect(within(jupe).queryByText(/Longueur/)).toBeNull();
    expect(document.documentElement.dataset["appProfile"]).toBe("apparel");
  });

  it("« Ajouter un article » : article, référence, prix à la pièce, alerte en pièces", async () => {
    const created = ownerArticle({
      id: "art-chemise-gris",
      display_name: "Chemise homme — Gris",
      brand: null,
      model: null,
      stock_unit: "PIECE",
      attributes: {},
      base_price: 1_500,
      min_price: null,
      last_cost: null,
      wac: null,
    });
    const { user, fake } = openApparelStock(
      "owner",
      { [ARTICLES]: json(201, created) },
      `${V2_STOCK}/nouvel-article`,
    );
    const form = within(await screen.findByRole("form", { name: "Nouvel article" }));
    expect(form.queryByLabelText(/Longueur/)).toBeNull();
    await user.click(form.getByRole("button", { name: SAVE_LABEL }));
    expect(form.getByText(ITEM_REQUIRED)).toBeVisible();
    expect(form.getByText(PIECE_PRICE_REQUIRED)).toBeVisible();
    await user.type(form.getByLabelText("Article"), "Chemise homme");
    await user.type(form.getByLabelText("Référence (facultatif)"), "Gris");
    await user.type(form.getByLabelText(/^Prix de vente à la pièce/), "1500");
    await user.type(form.getByLabelText(/^Alerte stock bas/), "20");
    await user.click(form.getByRole("button", { name: SAVE_LABEL }));
    expect(await screen.findByText(`${CREATED_TITLE} : Chemise homme — Gris`)).toBeVisible();
    const call = fake.calls.find((one) => `${one.method} ${one.url}`.startsWith(ARTICLES));
    expect(call?.body).toEqual({
      fields: { name: "Chemise homme — Gris" },
      base_price: 1500,
      alert_threshold: "20",
    });
  });
});
