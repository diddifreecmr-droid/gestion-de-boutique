import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OFFLINE_MESSAGE } from "../../../features/purchasing/purchaseErrors";
import { axeViolations } from "../../../testing/axe";
import { apiError } from "../../../testing/fakeApi";
import { V2_STOCK } from "../stockFixtures";
import { CONFIRM_PRICES, PRICE_GAP_TITLE } from "./ArrivalDialogs";
import {
  addFabric,
  card,
  chooseSupplier,
  linesList,
  mainAlert,
  money,
  openArrival,
  plain,
  priceField,
  PURCHASES,
  recordPurchase,
  sentPurchase,
  V2_ARRIVAL,
  validateArrival,
} from "./arrivalFixtures";
import { NO_LINE, recordedText, SUPPLIER_REQUIRED, VALIDATE_LINE } from "./arrivalText";

beforeEach(() => {
  window.localStorage.clear();
});
// Parcours longs (recherche avec pause de 0,3 s, plusieurs cartes) : marge sous charge.
vi.setConfig({ testTimeout: 15_000 });

type View = ReturnType<typeof openArrival>;

/** Fournisseur choisi, Tergal 60 m à 63 000, carte validée. */
async function withTergal(view: View) {
  await chooseSupplier(view.user, "Mba", "Éts Mbarga");
  await addFabric(view.user, "tergal", "Tergal — Gris");
  await view.user.type(screen.getByLabelText("Quantité reçue"), "60");
  await view.user.type(priceField("Prix du lot"), "63000");
  await view.user.click(card("Tergal — Gris").getByRole("button", { name: VALIDATE_LINE }));
}

const payment = (name: string) =>
  within(screen.getByRole("radiogroup", { name: "Paiement du fournisseur" })).getByRole("radio", {
    name,
  });

describe("Nouvel arrivage v2 — coûts, paiement, erreurs (parcours Stock, étape 4)", () => {
  it("coûts répartis au prorata des lots : frais « other » avec les notes, coût au mètre coûts compris", async () => {
    const view = openArrival("owner");
    const { user, fake, container } = view;
    await withTergal(view);
    await addFabric(user, "wax", "Wax — Rouge");
    await user.type(screen.getByLabelText("Quantité reçue"), "90");
    await user.type(priceField("Prix du lot"), "150000");
    await user.click(card("Wax — Rouge").getByRole("button", { name: VALIDATE_LINE }));

    await user.type(priceField("Montant"), "20000");
    await user.type(screen.getByLabelText("Notes (facultatif)"), "Transport depuis Douala");
    const final = within(screen.getByRole("region", { name: "Coût au mètre, coûts compris" }));
    // 20 000 répartis : 5 915 sur le Tergal (63 000 / 213 000), le reste sur le Wax.
    expect(final.getByText("Tergal — Gris").nextElementSibling).toHaveTextContent(
      `${money(1050)} → ${money(1149)}/m`,
    );
    expect(final.getByText("Wax — Rouge").nextElementSibling).toHaveTextContent(
      `${money(1667)} → ${money(1823)}/m`,
    );
    expect(plain(screen.getByText("Coût total du bon").closest("p")?.textContent ?? "")).toBe(
      `Coût total du bon2 tissus + coûts${money(233_000)}`,
    );
    expect(await axeViolations(container)).toEqual([]);
    await user.click(validateArrival());
    await screen.findByText(plain(recordedText(2, "150.000")));
    expect(sentPurchase(fake.calls)).toMatchObject({
      fees: [{ kind: "other", amount: 20_000, label: "Transport depuis Douala" }],
      payments: [{ amount: 233_000, mode_id: "pm-cash", reference: null }],
    });
  });

  it("à crédit : l'acompte part en payments[], « Reste à payer » calculé ; sans acompte, rien", async () => {
    const view = openArrival("owner");
    const { user, fake } = view;
    await withTergal(view);
    await user.click(payment("À crédit"));
    await user.type(priceField("Acompte déjà versé"), "20000");
    expect(plain(screen.getByText("Reste à payer").closest("p")?.textContent ?? "")).toBe(
      `Reste à payer${money(43_000)}`,
    );
    await user.click(validateArrival());
    await screen.findByText(plain(recordedText(1, "60.000")));
    expect(sentPurchase(fake.calls)).toMatchObject({
      payments: [{ amount: 20_000, mode_id: "pm-cash", reference: null }],
    });

    view.unmount();
    const again = openArrival("owner");
    await withTergal(again);
    await again.user.click(payment("À crédit"));
    await again.user.click(validateArrival());
    await screen.findByText(plain(recordedText(1, "60.000")));
    expect(sentPurchase(again.fake.calls).payments).toEqual([]);
  });

  it("sans tissu puis sans fournisseur : messages clairs, rien n'est envoyé", async () => {
    const { user, fake } = openArrival("owner");
    await screen.findByLabelText("Fournisseur");
    await user.click(validateArrival());
    expect(await mainAlert()).toHaveTextContent(NO_LINE);
    await addFabric(user, "tergal", "Tergal — Gris");
    await user.type(screen.getByLabelText("Quantité reçue"), "60");
    await user.type(priceField("Prix du lot"), "63000");
    await user.click(validateArrival());
    expect(screen.getByText(SUPPLIER_REQUIRED)).toBeVisible();
    expect(fake.count(PURCHASES)).toBe(0);
  });

  it("refus du serveur : message annoncé (role=alert), la saisie reste", async () => {
    const view = openArrival("owner", {
      [PURCHASES]: apiError(422, "VALIDATION_ERROR", "Lieu manquant", { field: "location_id" }),
    });
    await withTergal(view);
    await view.user.click(validateArrival());
    expect(await mainAlert()).toHaveTextContent(/Aucun lieu de réception par défaut/);
    expect(view.router.state.location.pathname).toBe(V2_ARRIVAL);
    expect(linesList()).toBeVisible();
  });

  it("hors connexion : « Connexion nécessaire », la saisie reste (aucune file hors ligne)", async () => {
    const view = openArrival("owner", { [PURCHASES]: new TypeError("Failed to fetch") });
    await withTergal(view);
    await view.user.click(validateArrival());
    expect(await mainAlert()).toHaveTextContent(OFFLINE_MESSAGE);
    expect(linesList()).toBeVisible();
  });

  it("écart de prix : confirmation, puis le même arrivage repart confirmé", async () => {
    const gap = apiError(422, "PRICE_GAP_CONFIRMATION_REQUIRED", "Écart de prix", {
      lines: [{ line: 0, article_id: "art-tergal-gris", last_cost: 500, unit_price: 1050 }],
    });
    const view = openArrival("owner", { [PURCHASES]: [gap, recordPurchase] });
    await withTergal(view);
    await view.user.click(validateArrival());
    const dialog = await screen.findByRole("dialog", { name: PRICE_GAP_TITLE });
    expect(dialog).toHaveTextContent(`Tergal — Gris : Le dernier achat était à ${money(500)}`);
    await view.user.click(within(dialog).getByRole("button", { name: CONFIRM_PRICES }));
    await screen.findByText(plain(recordedText(1, "60.000")));
    expect(view.router.state.location.pathname).toBe(V2_STOCK);
    expect(sentPurchase(view.fake.calls, 0).confirm_price_gap).toBe(false);
    expect(sentPurchase(view.fake.calls, 1).confirm_price_gap).toBe(true);
  });
});
