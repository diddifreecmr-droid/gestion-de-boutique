import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { NAME_REQUIRED } from "./saleChecks";
import { openWithLine, sentSale, V2_HOME, validateSale } from "./saleFixtures";

beforeEach(() => {
  window.localStorage.clear();
});

const payment = (name: string) =>
  within(screen.getByRole("radiogroup", { name: "Paiement" })).getByRole("radio", { name });
const OPTIONAL_NAME = "Nom du client (facultatif)";
const PHONE = "Numéro du client (facultatif)";
const telFields = () =>
  screen.queryAllByRole("textbox").filter((box) => box.getAttribute("type") === "tel");

describe("Nouvelle vente v2 — client et numéro (parcours étapes 5, 6, 8)", () => {
  it("le nom du client est visible au-dessus du paiement pour chaque choix ; obligatoire au crédit seulement", async () => {
    const { user } = await openWithLine();
    const above = (field: HTMLElement) =>
      field.compareDocumentPosition(screen.getByRole("radiogroup", { name: "Paiement" })) &
      Node.DOCUMENT_POSITION_FOLLOWING;
    expect(above(screen.getByLabelText(OPTIONAL_NAME))).toBeTruthy();
    expect(screen.queryByLabelText(PHONE)).toBeNull();
    await user.click(payment("Mobile Money"));
    expect(above(screen.getByLabelText(OPTIONAL_NAME))).toBeTruthy();
    expect(screen.getByLabelText(PHONE)).toBeVisible();
    await user.click(payment("Crédit"));
    expect(screen.queryByLabelText(OPTIONAL_NAME)).toBeNull();
    expect(above(screen.getByLabelText("Nom du client"))).toBeTruthy();
    expect(screen.getByLabelText(PHONE)).toBeVisible();
    await user.click(validateSale());
    expect(screen.getByText(NAME_REQUIRED)).toBeVisible();
    await user.click(payment("Espèces"));
    expect(screen.queryByLabelText(PHONE)).toBeNull();
    expect(screen.queryByText(NAME_REQUIRED)).toBeNull();
  });

  it("Espèces avec un nom : client créé avec la vente, sans numéro", async () => {
    const { user, recordSale } = await openWithLine();
    await user.type(screen.getByLabelText(OPTIONAL_NAME), "Awa");
    await user.click(await screen.findByRole("button", { name: /Ajouter « Awa »/ }));
    expect(screen.getByText("Nouveau client")).toBeVisible();
    await user.click(validateSale());
    await screen.findByRole("heading", { name: /V-000001/ });
    expect(sentSale(recordSale)).toMatchObject({
      kind: "cash",
      customer: { id: null, name: "Awa", phone: null, kind: "individual" },
      payments: [{ mode_id: "pm-cash", amount: 7500, reference: null }],
    });
  });

  it("Mobile Money, nouveau client : un seul champ numéro, envoyé en référence et sur la fiche", async () => {
    const { user, recordSale } = await openWithLine();
    await user.click(payment("Mobile Money"));
    expect(telFields()).toHaveLength(1);
    expect(screen.queryByLabelText("Numéro Mobile Money (facultatif)")).toBeNull();
    await user.type(screen.getByLabelText(PHONE), "690112233");
    await user.type(screen.getByLabelText(OPTIONAL_NAME), "Ibrahim");
    await user.click(await screen.findByRole("button", { name: /Ajouter « Ibrahim »/ }));
    expect(screen.getByLabelText(PHONE)).toHaveValue("690112233");
    await user.click(validateSale());
    await screen.findByRole("heading", { name: /V-000001/ });
    expect(sentSale(recordSale)).toMatchObject({
      kind: "cash",
      customer: { id: null, name: "Ibrahim", phone: "+237690112233" },
      payments: [{ mode_id: "pm-orange", amount: 7500, reference: "690112233" }],
    });
  });

  it("Mobile Money, client existant : son numéro s'affiche, modifiable pour cette vente", async () => {
    const { user, recordSale } = await openWithLine();
    await user.click(payment("Mobile Money"));
    await user.type(screen.getByLabelText(OPTIONAL_NAME), "mou");
    await user.click(await screen.findByRole("button", { name: /Moussa Abdou/ }));
    const phone = screen.getByLabelText(PHONE);
    expect(phone).toHaveValue("+237690000000");
    await user.clear(phone);
    await user.type(phone, "699887766");
    await user.click(validateSale());
    await screen.findByRole("heading", { name: /V-000001/ });
    expect(sentSale(recordSale)).toMatchObject({
      customer: { id: "cus-moussa", name: "Moussa Abdou", phone: "+237699887766" },
      payments: [{ mode_id: "pm-orange", amount: 7500, reference: "699887766" }],
    });
  });

  it("vente enregistrée : « Voir le détail de la vente » ouvre sa fiche dans Ventes", async () => {
    const { user, recordSale, router } = await openWithLine();
    await user.click(validateSale());
    await screen.findByRole("heading", { name: /V-000001/ });
    expect(screen.getByRole("button", { name: "Imprimer" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Nouvelle vente" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Voir le détail de la vente" }));
    expect(router.state.location.pathname).toBe(`${V2_HOME}/ventes`);
    expect(router.state.location.search).toBe(`?id=${sentSale(recordSale).id}`);
  });

  it("vente enregistrée : le retour du haut dit « Retour à l'accueil » et y mène", async () => {
    const { user, router } = await openWithLine();
    await user.click(validateSale());
    await screen.findByRole("heading", { name: /V-000001/ });
    expect(screen.queryByRole("button", { name: "Retour" })).toBeNull();
    const back = screen.getByRole("button", { name: "Retour à l'accueil" });
    expect(back).toHaveTextContent("Retour à l'accueil");
    await user.click(back);
    expect(router.state.location.pathname).toBe(V2_HOME);
  });
});
