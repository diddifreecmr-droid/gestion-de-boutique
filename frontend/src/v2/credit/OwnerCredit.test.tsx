import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axeViolations } from "../../testing/axe";
import { NOW, TODAY } from "../../testing/dashboard";
import { setClock } from "../../testing/expensesApi";
import { apiError, json } from "../../testing/fakeApi";
import { receivable } from "../../testing/receivables";
import { money, plain } from "../../testing/renderSale";
import {
  ADD_DEBT,
  BACK_TO_LIST,
  debtDoneDetail,
  debtDoneTitle,
  DONE_TITLE,
  LIST_FAILED,
  NO_DEBTOR,
  PAYMENT_TITLE,
  SUBMIT_DEBT,
  SUBMIT_PAYMENT,
} from "./creditText";
import { AMINATA_DUE, LEGACY, LIST, openV2Credit, search } from "./creditFixtures";

beforeEach(() => {
  window.localStorage.clear();
  setClock(NOW);
});
afterEach(() => {
  vi.useRealTimers();
});

const main = () => within(screen.getByRole("main"));
const debtors = () => screen.findByRole("list", { name: "Clients qui doivent" });
const rowTexts = (list: HTMLElement) =>
  within(list)
    .getAllByRole("listitem")
    .map((item) => plain(item.textContent));

describe("Créances v2 du gérant (parcours Créances, Figma G0 à G3)", () => {
  it("liste : À recevoir, deux actions, recherche, une ligne par client (reste décroissant)", async () => {
    const { user, fake, container } = openV2Credit("owner", {
      [search("Mou")]: json(200, { items: [] }),
    });
    const list = await debtors();
    expect(main().getByRole("heading", { level: 1, name: "Créances" })).toBeVisible();
    expect(plain(screen.getByText("À recevoir").closest("p")?.textContent ?? "")).toContain(
      money(26_000),
    );
    expect(screen.getByText("2 clients")).toBeVisible();
    expect(screen.getByRole("button", { name: PAYMENT_TITLE })).toBeVisible();
    expect(screen.getByRole("button", { name: ADD_DEBT })).toBeVisible();
    expect(rowTexts(list)).toEqual([
      `Moussa Kamga+237655210987 · depuis 58 jours${money(17_000)}`,
      `Aminata Bello+237677123456 · depuis 28 jours · dernier versement le 02/11/2026${money(9_000)}`,
    ]);
    expect(main().queryByText(/garant|rappel|perte|pièce jointe/i)).toBeNull();
    expect(await axeViolations(container)).toEqual([]);

    await user.type(screen.getByLabelText("Chercher un client"), "Mou");
    await vi.waitFor(() => {
      expect(fake.count(search("Mou"))).toBe(1);
    });
    expect(rowTexts(await debtors())).toHaveLength(1);
    expect(screen.getByText("Moussa Kamga")).toBeVisible();
  });

  it("fiche : reste, achats à crédit, versements (qui a encaissé, commande), versement prérempli", async () => {
    const { user, container } = openV2Credit("owner");
    await user.click(within(await debtors()).getByRole("button", { name: /Aminata Bello/ }));
    expect(await screen.findByRole("heading", { level: 1, name: "Aminata Bello" })).toBeVisible();
    const due = await screen.findByRole("region", { name: "Reste à payer" });
    expect(plain(due.textContent)).toContain(money(AMINATA_DUE));
    expect(within(due).getByRole("link", { name: "Appeler" })).toHaveAttribute(
      "href",
      "tel:+237677123456",
    );
    expect(rowTexts(screen.getByRole("list", { name: "Achats à crédit" }))).toEqual([
      `V-000124 · 14/10/2026Total ${money(17_000)} · versé ${money(13_000)}${money(4_000)}`,
      `V-000131 · 05/11/2026Total ${money(5_000)} · versé ${money(0)}${money(5_000)}`,
    ]);
    expect(rowTexts(screen.getByRole("list", { name: "Versements" }))).toEqual([
      `02/11/2026Versement · V-000124 · encaissé par Issa · robe de mariage${money(3_000)}`,
      `14/10/2026Acompte · V-000124 · encaissé par Issa${money(10_000)}`,
    ]);
    expect(await axeViolations(container)).toEqual([]);

    await user.click(screen.getByRole("button", { name: PAYMENT_TITLE }));
    expect(await screen.findByRole("heading", { level: 1, name: PAYMENT_TITLE })).toBeVisible();
    expect(screen.getByLabelText("Client")).toHaveValue("Aminata Bello");
    expect(await screen.findByText(money(AMINATA_DUE))).toBeVisible();
    await user.type(screen.getByLabelText("Montant"), "5000");
    await user.click(screen.getByRole("button", { name: SUBMIT_PAYMENT }));
    expect(await screen.findByRole("heading", { level: 1, name: DONE_TITLE })).toBeVisible();
    await user.click(screen.getByRole("button", { name: BACK_TO_LIST }));
    expect(await debtors()).toBeVisible();
  });

  it("ajouter une dette : nouveau client, montant, date du jour → liste avec le message", async () => {
    const created = receivable({
      id: "rec-new",
      origin: "legacy",
      sale_id: null,
      sale_number: null,
      customer: { id: "cust-new", name: "Christelle Ngo", phone: "+237690112233" },
      initial_amount: 15_000,
      remaining: 15_000,
      opened_on: "2026-10-15",
    });
    const { user, fake } = openV2Credit("owner", {
      [search("Christelle Ngo")]: json(200, { items: [] }),
      [LEGACY]: json(201, created),
    });
    await debtors();
    await user.click(screen.getByRole("button", { name: ADD_DEBT }));
    expect(await screen.findByRole("heading", { level: 1, name: ADD_DEBT })).toBeVisible();
    await user.type(screen.getByLabelText("Client"), "Christelle Ngo");
    await user.click(await screen.findByRole("button", { name: /Ajouter « Christelle Ngo »/ }));
    expect(screen.getByText("Nouveau client")).toBeVisible();
    await user.type(screen.getByLabelText("Téléphone (facultatif)"), "690112233");
    await user.type(screen.getByLabelText("Montant dû"), "15000");
    expect(screen.getByLabelText("Date")).toHaveValue(TODAY);
    await user.clear(screen.getByLabelText("Date"));
    await user.type(screen.getByLabelText("Date"), "2026-10-15");
    await user.click(screen.getByRole("button", { name: SUBMIT_DEBT }));

    const status = (await screen.findByText(debtDoneTitle("Christelle Ngo"))).closest(
      "[role='status']",
    );
    if (status === null) throw new Error("Le message n'est pas annoncé (role=status)");
    expect(plain(status.textContent)).toContain(plain(debtDoneDetail(15_000, "2026-10-15")));
    const sent = fake.calls.find((call) => `${call.method} ${call.url}` === LEGACY);
    if (sent === undefined) throw new Error("Aucune dette envoyée");
    expect(sent.body).toMatchObject({
      customer: { id: null, name: "Christelle Ngo", phone: "+237690112233", kind: "individual" },
      amount: 15_000,
      opened_on: "2026-10-15",
    });
    expect(fake.count(LIST)).toBe(2);
    expect(await debtors()).toBeVisible();
  });

  it("refus du serveur : message annoncé et « Réessayer » ; liste vide : phrase claire", async () => {
    const { user, fake } = openV2Credit("owner", {
      [LIST]: [
        apiError(500, "INTERNAL", "Panne du serveur"),
        json(200, { summary: { total_due: 0, debtor_count: 0, received_today: 0 }, items: [] }),
      ],
    });
    const message = await screen.findByText(`${LIST_FAILED} : Panne du serveur`);
    const alert = message.closest("[role='alert']");
    if (alert === null) throw new Error("Le message d'erreur n'est pas annoncé (role=alert)");
    await user.click(within(alert as HTMLElement).getByRole("button", { name: "Réessayer" }));
    expect(await screen.findByText(NO_DEBTOR)).toBeVisible();
    expect(fake.count(LIST)).toBe(2);
  });
});
