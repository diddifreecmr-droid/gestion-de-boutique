import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { axeViolations } from "../../testing/axe";
import { apiError } from "../../testing/fakeApi";
import { renderApp } from "../../testing/renderApp";
import { saleServer, type SaleRole } from "../../testing/salesServer";
import {
  card,
  linesList,
  mainAlert,
  money,
  pickArticle,
  plain,
  priceField,
  replaceText,
  SALES_URL,
  searchDialog,
  sentSale,
  V2_SALE,
  validateSale,
} from "./saleFixtures";

const HJ = "Haojue HJ125-8";
const NF = "Nanfang NF125-2";

beforeEach(() => {
  window.localStorage.clear();
});

/** Vente v2 sur le faux serveur Motos (Garoua) ; `minimum` : accord du gérant exigé. */
function openMotosSale(role: SaleRole = "seller", extra: Record<string, Response> = {}) {
  const server = saleServer(role);
  server.world.settings.minPriceRequiresApproval = true;
  const routes = new Proxy(server.routes, {
    get(target, key) {
      if (typeof key === "string" && key in extra) return extra[key];
      return Reflect.get(target, key) as unknown;
    },
  });
  return { ...renderApp(V2_SALE, routes), server, recordSale: server.recordSale };
}

describe("Nouvelle vente v2 — Motos (motos.md)", () => {
  it("une moto : couleur, châssis, prix total libre sous le minimum, sans demande de prix", async () => {
    const { user, recordSale, container } = openMotosSale("seller");
    await pickArticle(user, "haojue hj125", HJ);
    const moto = card(HJ);
    expect(moto.queryByRole("radio", { name: "Prix total" })).toBeNull();
    expect(moto.queryByLabelText(/Quantité/)).toBeNull();
    expect(moto.queryByLabelText(/moteur/i)).toBeNull();
    expect(plain(priceField("Prix total").value)).toBe("780 000");
    // Cinq couleurs au plus (décision client du 2026-12-14).
    const colors = within(moto.getByLabelText("Couleur")).getAllByRole("option");
    expect(colors.map((option) => option.textContent).filter((label) => label !== "")).toEqual(
      expect.arrayContaining(["Rouge", "Noir", "Bleu", "Blanc", "Gris"]),
    );
    expect(colors.filter((option) => (option as HTMLOptionElement).value !== "")).toHaveLength(5);
    await user.selectOptions(moto.getByLabelText("Couleur"), "Rouge");
    await user.type(moto.getByLabelText("Numéro de châssis (facultatif)"), "LBP12A0N04127");
    await replaceText(user, priceField("Prix total"), "620000");
    expect(plain(moto.getByText(/^Ligne · /).closest("p")?.textContent ?? "")).toBe(
      `Ligne · 1 motoRouge · Châssis LBP12A0N04127${money(620000)}`,
    );
    expect(await axeViolations(container)).toEqual([]);
    await user.click(moto.getByRole("button", { name: "Valider l'article" }));
    const row = within(linesList()).getByRole("button", { name: /Haojue/ });
    expect(plain(row.textContent)).toBe(`${HJ}Rouge · Châssis LBP12A0N04127${money(620000)}`);

    await user.click(validateSale());
    expect(await screen.findByRole("heading", { name: /Vente enregistrée/ })).toBeVisible();
    const sent = sentSale(recordSale);
    expect(sent.free_price).toBe(true);
    expect(sent.price_request_id).toBeNull();
    expect(sent.lines).toEqual([
      {
        article_id: "art-hj125-8",
        sale_mode: "unit",
        quantity: "1",
        details: [{ color: "Rouge", chassis_number: "LBP12A0N04127" }],
        line_total: 620000,
      },
    ]);
  });

  it("châssis facultatif ; couleur obligatoire ; deux motos du même modèle = deux lignes", async () => {
    const { user, recordSale } = openMotosSale("owner");
    await pickArticle(user, "haojue hj125", HJ);
    await user.click(card(HJ).getByRole("button", { name: "Valider l'article" }));
    expect(await card(HJ).findByText("Choisissez la couleur")).toBeVisible();
    await user.selectOptions(card(HJ).getByLabelText("Couleur"), "Noir");
    await user.click(card(HJ).getByRole("button", { name: "Valider l'article" }));
    expect(plain(within(linesList()).getByRole("button", { name: /Haojue/ }).textContent)).toBe(
      `${HJ}Noir · Châssis non saisi${money(780000)}`,
    );
    await user.click(screen.getByRole("button", { name: "Ajouter un article" }));
    await pickArticle(user, "haojue hj125", HJ);
    await user.selectOptions(card(HJ).getByLabelText("Couleur"), "Bleu");
    await user.click(validateSale());
    expect(await screen.findByRole("heading", { name: /Vente enregistrée/ })).toBeVisible();
    expect(sentSale(recordSale).lines.map((line) => line.details)).toEqual([
      [{ color: "Bleu", chassis_number: null }], // nouvelle carte en haut (étape 4 bis)
      [{ color: "Noir", chassis_number: null }],
    ]);
  });

  it("pas de vente sans stock : « Rupture » à 0, et quand toutes les motos sont déjà dans la vente", async () => {
    const { user } = openMotosSale("owner");
    const dialog = await searchDialog();
    await user.type(within(dialog).getByLabelText("Nom ou référence de l'article"), "dk150");
    const list = await within(dialog).findByRole(
      "list",
      { name: "Articles trouvés" },
      {
        timeout: 3000,
      },
    );
    expect(within(list).queryByRole("button")).toBeNull();
    expect(within(list).getByText("Rupture")).toBeVisible();
    await user.click(within(dialog).getByRole("button", { name: "Fermer la recherche" }));
    await user.click(screen.getByRole("button", { name: "Ajouter un article" }));
    await pickArticle(user, "nanfang nf125", NF); // 1 seule moto à Garoua
    await user.selectOptions(card(NF).getByLabelText("Couleur"), "Rouge");
    await user.click(card(NF).getByRole("button", { name: "Valider l'article" }));
    await user.click(screen.getByRole("button", { name: "Ajouter un article" }));
    const again = await searchDialog();
    await user.type(within(again).getByLabelText("Nom ou référence de l'article"), "nanfang nf125");
    const found = await within(again).findByRole(
      "list",
      { name: "Articles trouvés" },
      {
        timeout: 3000,
      },
    );
    expect(within(found).queryByRole("button", { name: new RegExp(NF) })).toBeNull();
    expect(plain(within(found).getByText(/Stock à Garoua/).textContent)).toBe(
      "Stock à Garoua : 0 moto",
    );
  });

  it("châssis déjà vendu : message clair, rien n'est perdu", async () => {
    const duplicate = apiError(409, "DUPLICATE", "Châssis déjà vendu", {
      field: "chassis_number",
      value: "LBX777",
      sale_number: "V-000042",
    });
    const { user } = openMotosSale("seller", { [SALES_URL]: duplicate });
    await pickArticle(user, "haojue hj125", HJ);
    await user.selectOptions(card(HJ).getByLabelText("Couleur"), "Rouge");
    await user.type(card(HJ).getByLabelText("Numéro de châssis (facultatif)"), "LBX777");
    await user.click(validateSale());
    expect((await mainAlert()).textContent).toContain(
      "Le numéro de châssis LBX777 a déjà été vendu (vente V-000042).",
    );
    expect(within(linesList()).getByRole("button", { name: /Haojue/ })).toBeVisible();
  });
});
