import { screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { LENGTH_EMPTY } from "../../features/sales/textile";
import { axeViolations } from "../../testing/axe";
import { OPEN_LINE_INCOMPLETE } from "./saleChecks";
import {
  addButton,
  card,
  linesList,
  mainAlert,
  money,
  openV2Sale,
  openWithLine,
  pickArticle,
  plain,
  priceField,
  searchDialog,
  sentSale,
  V2_HOME,
  validateSale,
} from "./saleFixtures";
import { ABANDON_TITLE, NO_ARTICLE_YET, VALIDATE_FIRST } from "./SaleScreen";

beforeEach(() => {
  window.localStorage.clear();
});

const lineRow = (name: string) =>
  within(linesList()).getByRole("button", { name: new RegExp(name) });
const isBefore = (a: HTMLElement, b: HTMLElement) =>
  (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

describe("Nouvelle vente v2 — articles (parcours étapes 1 à 5 bis)", () => {
  it("la fenêtre s'ouvre d'office ; l'article choisi s'ouvre en carte ; « Ajouter » est grisé", async () => {
    const { user, container } = openV2Sale("owner");
    expect(await searchDialog()).toBeVisible();
    await waitFor(() => {
      expect(screen.getByLabelText("Nom ou référence de l'article")).toHaveFocus();
    });
    await pickArticle(user, "wax", "Wax Fleur de mariage");
    expect(screen.queryByRole("dialog")).toBeNull();
    const wax = card("Wax Fleur de mariage");
    expect(plain(wax.getByText(/^Stock à/).textContent)).toBe(
      "Stock à Boutique : 54,9 m (≈ 10 rouleaux)",
    );
    expect(wax.getByRole("radio", { name: "Au mètre" })).toHaveAttribute("aria-checked", "true");
    expect(wax.getByRole("radio", { name: "Prix au mètre" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    expect(plain(priceField("Prix au mètre").value)).toBe("2 500");
    expect(addButton()).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByText(VALIDATE_FIRST)).toBeVisible();
    expect(await axeViolations(container)).toEqual([]);

    await user.type(screen.getByLabelText("Longueur"), "3");
    await user.click(wax.getByRole("button", { name: "Valider l'article" }));
    expect(screen.queryByRole("region", { name: "Wax Fleur de mariage" })).toBeNull();
    expect(plain(lineRow("Wax").textContent)).toBe(
      `Wax Fleur de mariage3 m × ${money(2500)}${money(7500)}`,
    );
    expect(addButton()).not.toHaveAttribute("aria-disabled");
  });

  it("2e article : la carte s'ouvre EN HAUT ; une seule carte ouverte ; ✕ retire l'article", async () => {
    const { user } = await openWithLine();
    await user.click(screen.getByRole("button", { name: "Valider l'article" }));
    await user.click(addButton());
    const dialog = await searchDialog();
    await user.type(within(dialog).getByLabelText("Nom ou référence de l'article"), "a");
    const found = await within(dialog).findByRole(
      "list",
      { name: "Articles trouvés" },
      { timeout: 3000 },
    );
    expect(within(found).queryByRole("button", { name: /Wax/ })).toBeNull(); // déjà dans la vente
    await user.click(within(found).getByRole("button", { name: /Bazin/ }));
    const bazin = screen.getByRole("region", { name: "Bazin riche" });
    expect(isBefore(bazin, linesList())).toBe(true);

    // Toucher la ligne du Wax alors que la carte du Bazin est incomplète : le Bazin reste ouvert.
    await user.click(lineRow("Wax"));
    expect(within(bazin).getByText(LENGTH_EMPTY)).toBeVisible();
    expect(screen.queryByRole("region", { name: "Wax Fleur de mariage" })).toBeNull();
    await user.type(screen.getByLabelText("Longueur"), "2");
    await user.click(lineRow("Wax"));
    expect(screen.queryByRole("region", { name: "Bazin riche" })).toBeNull();
    const wax = card("Wax Fleur de mariage");
    expect(screen.getByLabelText("Longueur")).toHaveValue("3");
    await user.click(wax.getByRole("button", { name: "Retirer Wax Fleur de mariage" }));
    expect(screen.queryByRole("region", { name: "Wax Fleur de mariage" })).toBeNull();
    expect(within(linesList()).getAllByRole("listitem")).toHaveLength(1);
  });

  it("« Prix total » : total gardé tel quel, prix au mètre approché ; carte complète validée d'office", async () => {
    const { user, recordSale, container } = await openWithLine("owner");
    const wax = card("Wax Fleur de mariage");
    await user.click(wax.getByRole("radio", { name: "Prix total" }));
    await user.type(priceField("Prix total"), "10000");
    expect(plain(wax.getByText("Ligne").closest("p")?.textContent ?? "")).toBe(
      `Ligne3 m · ≈ ${money(3333)}/m${money(10_000)}`,
    );
    expect(await axeViolations(container)).toEqual([]);
    await user.click(validateSale());
    expect(await screen.findByRole("heading", { name: /V-000001/ })).toBeVisible();
    expect(sentSale(recordSale).lines).toEqual([
      {
        article_id: "art-wx",
        sale_mode: "meter",
        quantity: "3.0",
        line_total: 10_000,
        details: [],
      },
    ]);
    expect(sentSale(recordSale).payments).toEqual([
      { mode_id: "pm-cash", amount: 10_000, reference: null },
    ]);
    expect(screen.getByText(/3 m × 3\s333/)).toBeVisible();
  });

  it("carte incomplète à « Valider la vente » : message clair, rien n'est envoyé", async () => {
    const { user, recordSale } = openV2Sale();
    await pickArticle(user, "wax", "Wax Fleur de mariage");
    await user.click(validateSale());
    expect(await mainAlert()).toHaveTextContent(OPEN_LINE_INCOMPLETE);
    expect(card("Wax Fleur de mariage").getByText(LENGTH_EMPTY)).toBeVisible();
    expect(recordSale).not.toHaveBeenCalled();
  });

  it("« Au rouleau » : prix du rouleau pré-rempli, 2 rouleaux envoyés en `unit_price`", async () => {
    const { user, recordSale } = openV2Sale();
    await pickArticle(user, "wax", "Wax Fleur de mariage");
    const wax = card("Wax Fleur de mariage");
    await user.click(wax.getByRole("radio", { name: "Au rouleau" }));
    expect(plain(priceField("Prix du rouleau").value)).toBe("13 000");
    await user.click(wax.getByRole("button", { name: /plus un/ }));
    await user.click(validateSale());
    await screen.findByRole("heading", { name: /V-000001/ });
    expect(sentSale(recordSale).lines[0]).toEqual({
      article_id: "art-wx",
      sale_mode: "piece",
      quantity: "2",
      unit_price: 13_000,
      details: [],
    });
  });

  it("fenêtre fermée sans article : écran vide ; ‹ sort sans question ; avec articles, confirmation", async () => {
    const { user, router } = openV2Sale();
    await user.click(
      within(await searchDialog()).getByRole("button", { name: "Fermer la recherche" }),
    );
    expect(screen.getByText(NO_ARTICLE_YET)).toBeVisible();
    expect(addButton()).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Retour" }));
    expect(router.state.location.pathname).toBe(V2_HOME);

    await router.navigate(`${V2_HOME}/vente/nouvelle`);
    await pickArticle(user, "wax", "Wax Fleur de mariage");
    await user.click(screen.getByRole("button", { name: "Retour" }));
    const dialog = screen.getByRole("dialog", { name: ABANDON_TITLE });
    await user.click(within(dialog).getByRole("button", { name: "Continuer la vente" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("region", { name: "Wax Fleur de mariage" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Retour" }));
    await user.click(screen.getByRole("button", { name: "Abandonner" }));
    expect(router.state.location.pathname).toBe(V2_HOME);
  });
});
