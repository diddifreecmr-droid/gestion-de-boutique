import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { apparelWorld, CHEMISE } from "../../testing/apparelSale";
import { axeViolations } from "../../testing/axe";
import { renderApp } from "../../testing/renderApp";
import type { SaleRole } from "../../testing/salesServer";
import { NOTE_LABEL } from "./LineNote";
import {
  card,
  linesList,
  money,
  openWithLine,
  pickArticle,
  plain,
  priceField,
  sentSale,
  V2_SALE,
  validateSale,
} from "./saleFixtures";

beforeEach(() => {
  window.localStorage.clear();
});

function openApparelSale(role: SaleRole = "owner") {
  const world = apparelWorld(role);
  return { ...renderApp(V2_SALE, world.routes), ...world, recordSale: world.server.recordSale };
}

describe("Nouvelle vente v2 — Prêt-à-porter (pret-a-porter.md)", () => {
  it("vente en pièces avec « Détail » : ligne repliée, envoi, thème violet", async () => {
    const { user, recordSale, container } = openApparelSale("owner");
    await pickArticle(user, "chemise", CHEMISE.name);
    const chemise = card(CHEMISE.name);
    expect(plain(chemise.getByText(/^Stock à/).textContent)).toBe("Stock à Boutique : 105 pièces");
    expect(chemise.queryByRole("radio", { name: "Au mètre" })).toBeNull();
    expect(chemise.getByRole("radio", { name: "Prix à la pièce" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(plain(priceField("Prix à la pièce").value)).toBe("1 500");
    await user.click(chemise.getByRole("button", { name: "Quantité : plus un" }));
    await user.click(chemise.getByRole("button", { name: "Quantité : plus un" }));
    await user.type(screen.getByLabelText(NOTE_LABEL), "2 M, 1 L");
    expect(plain(chemise.getByText("Ligne").closest("p")?.textContent ?? "")).toBe(
      `Ligne3 pièces × ${money(1500)}${money(4500)}`,
    );
    expect(await axeViolations(container)).toEqual([]);
    await user.click(chemise.getByRole("button", { name: "Valider l'article" }));
    const row = within(linesList()).getByRole("button", { name: /Chemise/ });
    expect(plain(row.textContent)).toBe(
      `${CHEMISE.name}3 pièces × ${money(1500)} · 2 M, 1 L${money(4500)}`,
    );
    expect(document.documentElement.dataset["appProfile"]).toBe("apparel");

    await user.click(validateSale());
    expect(await screen.findByRole("heading", { name: /V-000001/ })).toBeVisible();
    expect(sentSale(recordSale).lines).toEqual([
      {
        article_id: CHEMISE.id,
        sale_mode: "unit",
        quantity: "3",
        details: [],
        note: "2 M, 1 L",
        unit_price: 1500,
      },
    ]);
  });

  it("« Prix total » en pièces ; « Détail » vide : rien n'est envoyé", async () => {
    const { user, recordSale } = openApparelSale("seller");
    await pickArticle(user, "chemise", CHEMISE.name);
    const chemise = card(CHEMISE.name);
    await user.click(chemise.getByRole("button", { name: "Quantité : plus un" }));
    await user.click(chemise.getByRole("radio", { name: "Prix total" }));
    await user.type(priceField("Prix total"), "2500");
    expect(plain(chemise.getByText("Ligne").closest("p")?.textContent ?? "")).toBe(
      `Ligne2 pièces · ≈ ${money(1250)}/pièce${money(2500)}`,
    );
    await user.click(validateSale());
    expect(await screen.findByRole("heading", { name: /V-000001/ })).toBeVisible();
    expect(sentSale(recordSale).lines).toEqual([
      { article_id: CHEMISE.id, sale_mode: "unit", quantity: "2", details: [], line_total: 2500 },
    ]);
  });

  it("Textile inchangé : pas de champ « Détail » sur la carte", async () => {
    await openWithLine("owner");
    expect(card("Wax Fleur de mariage").queryByLabelText(NOTE_LABEL)).toBeNull();
    expect(document.documentElement.dataset["appProfile"]).toBe("textile");
  });
});
