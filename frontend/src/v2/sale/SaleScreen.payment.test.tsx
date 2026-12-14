import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { OFFLINE_MESSAGE } from "../../features/sales/saleErrorMessage";
import { axeViolations } from "../../testing/axe";
import { apiError } from "../../testing/fakeApi";
import { FIX_FIELDS, NAME_REQUIRED, PHONE_INVALID } from "./saleChecks";
import {
  mainAlert,
  money,
  openWithLine,
  plain,
  priceField,
  SALES_URL,
  sentSale,
  validateSale,
} from "./saleFixtures";

beforeEach(() => {
  window.localStorage.clear();
});

const payment = (name: string) =>
  within(screen.getByRole("radiogroup", { name: "Paiement" })).getByRole("radio", { name });
const total = () => screen.getByText("Total").closest("p");

describe("Nouvelle vente v2 — paiement (parcours étapes 5 à 6 ter)", () => {
  it("trois choix, Espèces d'office : tout sur le mode espèces, sans client", async () => {
    const { user, recordSale, container } = await openWithLine();
    expect(
      within(screen.getByRole("radiogroup", { name: "Paiement" }))
        .getAllByRole("radio")
        .map((chip) => plain(chip.textContent)),
    ).toEqual(["Espèces", "Mobile Money", "Crédit"]);
    expect(payment("Espèces")).toHaveAttribute("aria-checked", "true");
    expect(plain(total()?.textContent ?? "")).toBe(`Total1 article · Espèces${money(7500)}`);
    expect(await axeViolations(container)).toEqual([]);
    await user.click(validateSale());
    await screen.findByRole("heading", { name: /V-000001/ });
    expect(sentSale(recordSale)).toMatchObject({
      kind: "cash",
      customer: null,
      payments: [{ mode_id: "pm-cash", amount: 7500, reference: null }],
      credit: null,
    });
  });

  it("Mobile Money sans nom : le numéro du client part en référence, vente sans client", async () => {
    const { user, recordSale } = await openWithLine();
    await user.click(payment("Mobile Money"));
    await user.type(screen.getByLabelText("Numéro du client (facultatif)"), "690112233");
    expect(plain(total()?.textContent ?? "")).toContain("1 article · Mobile Money");
    await user.click(validateSale());
    await screen.findByRole("heading", { name: /V-000001/ });
    expect(sentSale(recordSale)).toMatchObject({
      kind: "cash",
      customer: null,
      payments: [{ mode_id: "pm-orange", amount: 7500, reference: "690112233" }],
    });
  });

  it("Crédit, nouveau client créé avec la vente, acompte : reste à payer, client en ligne", async () => {
    const { user, recordSale, container } = await openWithLine();
    await user.click(payment("Crédit"));
    await user.type(screen.getByLabelText("Nom du client"), "Ibrahim");
    const suggestions = await screen.findByRole("list", { name: "Clients proposés" });
    await user.click(within(suggestions).getByRole("button", { name: /Ajouter « Ibrahim »/ }));
    expect(screen.getByText("Nouveau client")).toBeVisible();
    await user.type(screen.getByLabelText("Numéro du client (facultatif)"), "690112233");
    await user.type(priceField("Acompte versé aujourd'hui"), "2000");
    expect(plain(screen.getByText("Reste à payer").closest("p")?.textContent ?? "")).toBe(
      `Reste à payer${money(5500)}`,
    );
    expect(await axeViolations(container)).toEqual([]);
    await user.click(validateSale());
    await screen.findByRole("heading", { name: /V-000001/ });
    expect(screen.getByText("Vente à crédit")).toBeVisible();
    expect(sentSale(recordSale)).toMatchObject({
      kind: "credit",
      customer: { id: null, name: "Ibrahim", phone: "+237690112233", kind: "individual" },
      payments: [{ mode_id: "pm-cash", amount: 2000, reference: null }],
      credit: { reminder_on: null, terms: null, guarantor: null },
    });
  });

  it("Crédit, client existant proposé pendant la frappe, acompte à 0 : aucun paiement", async () => {
    const { user, recordSale } = await openWithLine();
    await user.click(payment("Crédit"));
    await user.type(screen.getByLabelText("Nom du client"), "mou");
    await user.click(await screen.findByRole("button", { name: /Moussa Abdou/ }));
    expect(screen.getByLabelText("Nom du client")).toHaveValue("Moussa Abdou");
    expect(screen.getByLabelText("Numéro du client (facultatif)")).toHaveValue("+237690000000");
    expect(screen.getByText("Client existant")).toBeVisible();
    await user.click(validateSale());
    await screen.findByRole("heading", { name: /V-000001/ });
    expect(sentSale(recordSale)).toMatchObject({
      kind: "credit",
      customer: { id: "cus-moussa", name: "Moussa Abdou", phone: "+237690000000" },
      payments: [],
    });
  });

  it("Crédit sans nom, téléphone faux, acompte trop grand : messages sous les champs", async () => {
    const { user, recordSale } = await openWithLine();
    await user.click(payment("Crédit"));
    await user.click(validateSale());
    expect(await mainAlert()).toHaveTextContent(FIX_FIELDS);
    expect(screen.getByText(NAME_REQUIRED)).toBeVisible();
    await user.type(screen.getByLabelText("Nom du client"), "Ali");
    await user.click(await screen.findByRole("button", { name: /Ajouter « Ali »/ }));
    await user.type(screen.getByLabelText("Numéro du client (facultatif)"), "12");
    await user.type(priceField("Acompte versé aujourd'hui"), "9000");
    await user.click(validateSale());
    expect(screen.getByText(PHONE_INVALID)).toBeVisible();
    expect(screen.getByText(/L'acompte dépasse le montant de la vente/)).toBeVisible();
    expect(recordSale).not.toHaveBeenCalled();
  });

  it("refus du serveur : message clair (role=alert), la saisie reste", async () => {
    const { user } = await openWithLine("seller", {
      [SALES_URL]: apiError(403, "FORBIDDEN", "Interdit"),
    });
    await user.click(validateSale());
    expect(await mainAlert()).toHaveTextContent(
      "Vous n'avez pas le droit d'enregistrer cette vente.",
    );
    expect(screen.getByRole("list", { name: "Articles de la vente" })).toBeVisible();
  });

  it("hors connexion : « Connexion nécessaire », la vente est gardée et repart d'un appui", async () => {
    const net = { online: false };
    const { user, recordSale, fake } = await openWithLine("seller", {
      [SALES_URL]: () => {
        if (!net.online) throw new TypeError("Failed to fetch");
        return apiError(500, "INTERNAL", "jamais servi");
      },
    });
    await user.click(validateSale());
    expect(await mainAlert()).toHaveTextContent(OFFLINE_MESSAGE);
    expect(recordSale).not.toHaveBeenCalled();
    expect(fake.count(SALES_URL)).toBe(1);
    expect(screen.getByRole("list", { name: "Articles de la vente" })).toBeVisible();
  });
});
