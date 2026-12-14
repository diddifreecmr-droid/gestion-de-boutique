import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axeViolations } from "../../testing/axe";
import { NOW } from "../../testing/dashboard";
import { setClock } from "../../testing/expensesApi";
import { apiError } from "../../testing/fakeApi";
import { money, plain } from "../../testing/renderSale";
import {
  AMOUNT_REQUIRED,
  CUSTOMER_REQUIRED,
  DONE_TITLE,
  DUE_UNAVAILABLE,
  NEW_PAYMENT,
  overpaymentMessage,
  PAYMENT_FAILED,
  PAYMENT_OFFLINE,
  PAYMENT_TITLE,
  SUBMIT_PAYMENT,
} from "./creditText";
import { AMINATA, AMINATA_DUE, LIST, openV2Credit, payUrl, statementUrl } from "./creditFixtures";

beforeEach(() => {
  window.localStorage.clear();
  setClock(NOW);
});
afterEach(() => {
  vi.useRealTimers();
});

const main = () => within(screen.getByRole("main"));
const form = () => screen.findByRole("form", { name: PAYMENT_TITLE });
const mode = (name: string) =>
  within(screen.getByRole("radiogroup", { name: "Mode de paiement" })).getByRole("radio", { name });
const alert = () => main().findByRole("alert");

/** Ouvre l'onglet, choisit Aminata dans les propositions (son reste s'affiche). */
async function chooseAminata(extra = {}) {
  const view = openV2Credit("seller", extra);
  await form();
  await view.user.type(screen.getByLabelText("Client"), "Ami");
  const list = await screen.findByRole("list", { name: "Clients proposés" });
  await view.user.click(within(list).getByRole("button", { name: /Aminata Bello/ }));
  return view;
}

describe("Créances v2 du vendeur (parcours Créances, Figma V0 à V3)", () => {
  it("l'onglet est le formulaire de versement : ni liste de clients, ni chiffres, ni historique", async () => {
    const { fake, container } = openV2Credit("seller");
    expect(await form()).toBeVisible();
    expect(main().getByRole("heading", { level: 1, name: PAYMENT_TITLE })).toBeVisible();
    expect(main().getByLabelText("Client")).toBeVisible();
    expect(main().getByLabelText("Montant")).toBeVisible();
    expect(main().getByLabelText("Commande (facultatif)")).toBeVisible();
    expect(mode("Espèces")).toHaveAttribute("aria-checked", "true");
    expect(main().queryByText("À recevoir")).toBeNull();
    expect(main().queryByRole("button", { name: "Ajouter une dette" })).toBeNull();
    expect(main().queryByRole("list", { name: "Clients qui doivent" })).toBeNull();
    expect(fake.count(LIST)).toBe(0);
    expect(await axeViolations(container)).toEqual([]);
  });

  it("client proposé, reste affiché, Mobile Money et note « Commande » envoyés, confirmation", async () => {
    const { user, fake, container } = await chooseAminata();
    expect(await screen.findByText(money(AMINATA_DUE))).toBeVisible();
    expect(screen.getByText("Client existant")).toBeVisible();
    await user.type(screen.getByLabelText("Montant"), "5000");
    expect(
      plain(screen.getByText("Reste après ce versement").closest("p")?.textContent ?? ""),
    ).toContain(money(4_000));
    await user.click(mode("Mobile Money"));
    await user.type(screen.getByLabelText("Numéro Mobile Money (facultatif)"), "690112233");
    await user.type(screen.getByLabelText("Commande (facultatif)"), "robe de mariage");
    expect(await axeViolations(container)).toEqual([]);
    await user.click(screen.getByRole("button", { name: SUBMIT_PAYMENT }));

    expect(await screen.findByRole("heading", { level: 1, name: DONE_TITLE })).toBeVisible();
    const sent = fake.calls.find((call) => `${call.method} ${call.url}` === payUrl(AMINATA.id));
    if (sent === undefined) throw new Error("Aucun versement envoyé");
    expect(sent.body).toEqual({
      amount: 5_000,
      mode_id: "pm-orange",
      reference: "690112233",
      order_note: "robe de mariage",
    });
    expect(sent.headers.get("X-Captured-At")).not.toBeNull();
    expect(screen.getByText(/Aminata Bello · .* · encaissé par Issa/)).toBeVisible();
    expect(plain(screen.getByText("Reste à payer").closest("p")?.textContent ?? "")).toContain(
      money(4_000),
    );
    expect(screen.getByText("robe de mariage")).toBeVisible();
    const parts = within(screen.getByRole("list", { name: "Appliqué aux achats" }));
    expect(parts.getAllByRole("listitem").map((item) => plain(item.textContent))).toEqual([
      `V-000124soldé${money(4_000)}`,
      `V-000131reste ${money(4_000)}${money(1_000)}`,
    ]);
    expect(screen.queryByRole("button", { name: "Retour aux créances" })).toBeNull();

    await user.click(screen.getByRole("button", { name: NEW_PAYMENT }));
    expect(await form()).toBeVisible();
    expect(screen.getByLabelText("Client")).toHaveValue("");
  });

  it("trop-perçu : message clair avec le reste, rien n'est enregistré, la saisie reste", async () => {
    const { user } = await chooseAminata({
      [payUrl(AMINATA.id)]: apiError(422, "OVERPAYMENT", "Montant supérieur au dû", {
        remaining: AMINATA_DUE,
      }),
    });
    await user.type(screen.getByLabelText("Montant"), "12000");
    await user.click(screen.getByRole("button", { name: SUBMIT_PAYMENT }));
    expect(plain((await alert()).textContent)).toBe(plain(overpaymentMessage(AMINATA_DUE)));
    expect(plain(screen.getByLabelText<HTMLInputElement>("Montant").value)).toBe("12 000");
    expect(screen.queryByRole("heading", { name: DONE_TITLE })).toBeNull();
  });

  it("sans client choisi ni montant : messages sous les champs, rien n'est envoyé", async () => {
    const { user, fake } = openV2Credit("seller");
    await form();
    await user.click(screen.getByRole("button", { name: SUBMIT_PAYMENT }));
    expect(await alert()).toHaveTextContent(CUSTOMER_REQUIRED);
    expect(screen.getByText(AMOUNT_REQUIRED)).toBeVisible();
    expect(fake.calls.some((call) => `${call.method} ${call.url}` === payUrl(AMINATA.id))).toBe(
      false,
    );
  });

  it("reste illisible (404), refus du serveur puis coupure : messages, jamais un écran vide", async () => {
    const { user } = await chooseAminata({
      [statementUrl(AMINATA.id)]: apiError(404, "NOT_FOUND", "Client inconnu"),
      [payUrl(AMINATA.id)]: [
        apiError(500, "INTERNAL", "Panne du serveur"),
        new TypeError("Failed to fetch"),
      ],
    });
    expect(await screen.findByText(DUE_UNAVAILABLE)).toBeVisible();
    await user.type(screen.getByLabelText("Montant"), "1000");
    await user.click(screen.getByRole("button", { name: SUBMIT_PAYMENT }));
    expect(await alert()).toHaveTextContent(`${PAYMENT_FAILED} : Panne du serveur`);
    await user.click(screen.getByRole("button", { name: SUBMIT_PAYMENT }));
    await vi.waitFor(() => {
      expect(main().getByRole("alert")).toHaveTextContent(PAYMENT_OFFLINE);
    });
  });
});
