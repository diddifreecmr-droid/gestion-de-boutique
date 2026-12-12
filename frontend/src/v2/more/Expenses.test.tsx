import { screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { axeViolations } from "../../testing/axe";
import { expense, page, setClock } from "../../testing/expensesApi";
import { json } from "../../testing/fakeApi";
import { money, plain } from "../../testing/renderSale";
import { API, EXPENSES_POST, EXPENSES_URL, NOW, openV2More, V2_MORE } from "./moreFixtures";

beforeEach(() => {
  window.localStorage.clear();
  setClock(NOW);
});
afterEach(() => {
  vi.useRealTimers();
});

const PATH = `${V2_MORE}/depenses`;
const OCTOBER_URL = `GET ${API}/expenses?from=2026-10-01&to=2026-10-31`;
const november = () =>
  page([
    expense({
      id: "e-2",
      spent_on: "2026-11-11",
      amount: 25_000,
      description: "Électricité (ENEO)",
    }),
    expense({ id: "e-1", spent_on: "2026-11-05", amount: 10_000, description: null }),
  ]);
const rows = () =>
  within(screen.getByRole("list", { name: "Dépenses de la période" }))
    .getAllByRole("listitem")
    .map((row) => plain(row.textContent));

describe("Dépenses v2 (parcours Plus, P5)", () => {
  it("ce mois par défaut, total et liste par date ; mois précédent et suivant", async () => {
    const { user, container } = openV2More("owner", PATH, {
      [EXPENSES_URL]: json(200, november()),
      [OCTOBER_URL]: json(200, page([])),
    });
    expect(await screen.findByText(`Novembre · 2 dépenses`)).toBeVisible();
    expect(screen.getByText(money(35_000))).toBeVisible();
    expect(rows()).toEqual([
      `11/11/2026 · Électricité (ENEO)${money(25_000)}`,
      `05/11/2026 · Sans note${money(10_000)}`,
    ]);
    const period = within(screen.getByRole("group", { name: "Période" }));
    expect(period.getByText("Ce mois")).toBeVisible();
    expect(period.getByRole("button", { name: "Mois suivant" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(await axeViolations(container)).toEqual([]);

    await user.click(period.getByRole("button", { name: "Mois précédent" }));
    expect(await screen.findByText("Octobre 2026")).toBeVisible();
    expect(await screen.findByText("Aucune dépense sur cette période.")).toBeVisible();
    expect(screen.getByText("Octobre · Aucune dépense")).toBeVisible();
    await user.click(period.getByRole("button", { name: "Mois suivant" }));
    expect(await screen.findByText("Ce mois")).toBeVisible();
  });

  it("ajouter une dépense : montant, date, notes — sans catégorie ; retour avec message", async () => {
    const recorded = expense({
      id: "e-3",
      spent_on: "2026-11-10",
      amount: 15_000,
      description: "Loyer de novembre (moitié)",
    });
    const { user, fake } = openV2More("owner", PATH, {
      [EXPENSES_URL]: [json(200, page([])), json(200, page([recorded]))],
      [EXPENSES_POST]: json(201, recorded),
    });
    await user.click(await screen.findByRole("button", { name: "Ajouter une dépense" }));
    const form = within(await screen.findByRole("form", { name: "Ajouter une dépense" }));
    expect(form.getByLabelText("Date")).toHaveValue("2026-11-11");
    expect(form.queryByLabelText(/Catégorie/)).toBeNull();
    await user.click(form.getByRole("button", { name: "Enregistrer la dépense" }));
    expect(await form.findByRole("alert")).toHaveTextContent("Le montant est vide");
    await user.type(form.getByLabelText("Montant"), "15000");
    await user.clear(form.getByLabelText("Date"));
    await user.type(form.getByLabelText("Date"), "2026-11-10");
    await user.type(form.getByLabelText("Notes (facultatif)"), "Loyer de novembre (moitié)");
    await user.click(form.getByRole("button", { name: "Enregistrer la dépense" }));

    const notice = await screen.findByText(`Dépense enregistrée : ${money(15_000)}`);
    expect(plain(notice.parentElement?.textContent ?? "")).toBe(
      `Dépense enregistrée : ${money(15_000)}Le 10/11/2026 · Loyer de novembre (moitié).`,
    );
    expect(notice.closest("[role='status']")).not.toBeNull();
    const sent = fake.calls.find((call) => `${call.method} ${call.url}` === EXPENSES_POST);
    expect(sent?.body).toEqual({
      amount: 15_000,
      spent_on: "2026-11-10",
      description: "Loyer de novembre (moitié)",
    });
    expect(rows()).toEqual([`10/11/2026 · Loyer de novembre (moitié)${money(15_000)}`]);
  });
});
