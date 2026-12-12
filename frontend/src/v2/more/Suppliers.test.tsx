import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axeViolations } from "../../testing/axe";
import { setClock } from "../../testing/expensesApi";
import { apiError, json } from "../../testing/fakeApi";
import { money, plain } from "../../testing/renderSale";
import {
  ARRIVALS,
  MBARGA,
  MBASSI,
  mbargaSheet,
  NOW,
  openV2More,
  paymentResult,
  payUrl,
  PURCHASES_URL,
  purchasePage,
  SETTLED_SUPPLIER,
  sheetUrl,
  SUPPLIERS_URL,
  supplierAccount,
  V2_MORE,
} from "./moreFixtures";

beforeEach(() => {
  window.localStorage.clear();
  setClock(NOW);
});
afterEach(() => {
  vi.useRealTimers();
});

const PATH = `${V2_MORE}/fournisseurs`;
const suppliers = (list = [MBARGA, MBASSI, SETTLED_SUPPLIER]) => json(200, { items: list });
const rowTexts = (name: string) =>
  within(screen.getByRole("list", { name }))
    .getAllByRole("listitem")
    .map((row) => plain(row.textContent));

function open(extra: Record<string, Response | Response[]> = {}) {
  return openV2More("owner", PATH, {
    [SUPPLIERS_URL]: suppliers(),
    [PURCHASES_URL]: json(200, purchasePage(ARRIVALS)),
    ...extra,
  });
}

describe("Arrivages et fournisseurs v2 (P1, P2)", () => {
  it("total à payer, fournisseurs avec un reste, arrivages ; la fiche d'un fournisseur", async () => {
    const { user, container } = open({ [sheetUrl("sup-mbarga")]: json(200, mbargaSheet()) });
    expect(await screen.findByText(money(248_000))).toBeVisible();
    expect(rowTexts("Fournisseurs à payer")).toEqual([
      `Éts Mbarga1 arrivage non soldé${money(223_000)}`,
      `Mbassi Textiles1 arrivage non soldé${money(25_000)}`,
    ]);
    expect(rowTexts("Arrivages")).toEqual([
      `BL-2026-09 · 10/11/2026Éts Mbarga · 1 tissu · 195 m${money(323_000)}`,
      `BL-2026-08 · 02/11/2026Mbassi Textiles · 1 tissu · 120 m${money(185_000)}`,
      `Sans n° · 20/10/2026Éts Mbarga · 1 tissu · 60 m${money(70_000)}`,
    ]);
    expect(await axeViolations(container)).toEqual([]);

    await user.click(screen.getByRole("button", { name: /^Éts Mbarga/ }));
    expect(await screen.findByRole("heading", { name: "Éts Mbarga" })).toBeVisible();
    const balance = within(await screen.findByRole("region", { name: "Reste dû" }));
    expect(balance.getByText(money(223_000))).toBeVisible();
    expect(balance.getByText("699124578")).toBeVisible();
    expect(rowTexts("Arrivages")).toEqual([
      `BL-2026-09 · 10/11/2026Coût${money(323_000)}Versé${money(100_000)}Reste${money(223_000)}`,
      `Sans n° · 20/10/2026Coût${money(70_000)}Versé${money(70_000)}ResteSoldé`,
    ]);
    expect(rowTexts("Paiements")).toEqual([`10/11/2026 · EspècesBL-2026-09${money(100_000)}`]);
    expect(screen.getByRole("button", { name: "Payer ce fournisseur" })).toBeVisible();
  });

  it("liste refusée : message dans un rôle alert et « Réessayer »", async () => {
    const { user } = open({
      [SUPPLIERS_URL]: [apiError(500, "INTERNAL", "Panne"), suppliers()],
    });
    const message = await screen.findByText("Fournisseurs indisponibles : Panne");
    expect(message.closest("[role='alert']")).not.toBeNull();
    await user.click(screen.getByRole("button", { name: "Réessayer" }));
    expect(await screen.findByText(money(248_000))).toBeVisible();
  });
});

describe("Payer un fournisseur v2 (P3, P4)", () => {
  it("depuis la fiche : fournisseur rempli, reste après, Mobile Money, envoi, retour avec message", async () => {
    const { user, fake } = open({
      [sheetUrl("sup-mbarga")]: json(200, mbargaSheet()),
      [payUrl("sup-mbarga")]: json(201, paymentResult(100_000, 123_000)),
      [SUPPLIERS_URL]: [
        suppliers(),
        suppliers([supplierAccount({ balance: 123_000 }), MBASSI, SETTLED_SUPPLIER]),
      ],
    });
    await user.click(await screen.findByRole("button", { name: /^Éts Mbarga/ }));
    await user.click(await screen.findByRole("button", { name: "Payer ce fournisseur" }));
    const form = within(await screen.findByRole("form", { name: "Payer un fournisseur" }));
    expect(form.getByLabelText("Fournisseur")).toHaveValue("Éts Mbarga");
    expect(form.getByText("Reste dû").nextSibling).toHaveTextContent(money(223_000));
    await user.type(form.getByLabelText("Montant"), "100000");
    expect(form.getByText("Reste après ce paiement").nextSibling).toHaveTextContent(money(123_000));
    await user.click(form.getByRole("radio", { name: "Mobile Money" }));
    await user.type(form.getByLabelText("Numéro Mobile Money (facultatif)"), "699001122");
    await user.type(form.getByLabelText("Notes (facultatif)"), "versé à M. Mbarga fils");
    await user.click(form.getByRole("button", { name: "Valider le paiement" }));

    const notice = await screen.findByText(`Paiement enregistré : ${money(100_000)}`);
    expect(plain(notice.parentElement?.textContent ?? "")).toBe(
      `Paiement enregistré : ${money(100_000)}Éts Mbarga · Mobile Money. Reste dû : ${money(123_000)}.`,
    );
    expect(notice.closest("[role='status']")).not.toBeNull();
    const sent = fake.calls.find((call) => `${call.method} ${call.url}` === payUrl("sup-mbarga"));
    expect(sent?.body).toEqual({
      amount: 100_000,
      mode_id: "pm-orange",
      reference: "699001122",
      note: "versé à M. Mbarga fils",
    });
    // Les restes dus sont relus : le total à payer passe de 248 000 à 148 000.
    expect(await screen.findByText(money(148_000))).toBeVisible();
  });

  it("propositions, montant au-delà du dû : message clair, rien n'est enregistré", async () => {
    const { user } = open({
      [payUrl("sup-mbassi")]: apiError(422, "OVERPAYMENT", "Dépassement", { remaining: 25_000 }),
    });
    await user.click(await screen.findByRole("button", { name: "Payer un fournisseur" }));
    const form = within(await screen.findByRole("form", { name: "Payer un fournisseur" }));
    await user.type(form.getByLabelText("Fournisseur"), "mba");
    expect(rowTexts("Fournisseurs proposés")).toEqual([
      `Éts Mbarga${money(223_000)}`,
      `Mbassi Textiles${money(25_000)}`,
    ]);
    await user.click(form.getByRole("button", { name: /^Mbassi Textiles/ }));
    expect(form.getByLabelText("Fournisseur")).toHaveValue("Mbassi Textiles");
    await user.type(form.getByLabelText("Montant"), "30000");
    expect(form.getByText("Reste après ce paiement").nextSibling).toHaveTextContent(money(0));
    await user.click(form.getByRole("button", { name: "Valider le paiement" }));
    expect(await form.findByRole("alert")).toHaveTextContent(
      `Le montant dépasse ce que vous devez à ce fournisseur : reste dû ${money(25_000)}. Rien n'a été enregistré.`,
    );
    expect(form.getByLabelText("Montant")).toHaveDisplayValue(/30/);
  });
});
