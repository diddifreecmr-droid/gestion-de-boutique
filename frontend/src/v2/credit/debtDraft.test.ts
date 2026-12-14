import { describe, expect, it } from "vitest";
import { AMOUNT_REQUIRED, CUSTOMER_REQUIRED } from "./creditText";
import { pickedOf, pickOf } from "./customerPick";
import { AMINATA } from "./creditFixtures";
import {
  DATE_IN_FUTURE,
  debtBody,
  debtProblems,
  DEFAULT_DEBT_NOTE,
  emptyDebt,
  PHONE_INVALID,
} from "./debtDraft";

const TODAY = "2026-11-11";

describe("debtDraft : contrôles et corps de POST /receivables", () => {
  it("vide : client, montant demandés ; date future refusée ; téléphone faux refusé", () => {
    const empty = emptyDebt(TODAY);
    expect(debtProblems(empty, TODAY)).toEqual({
      customer: CUSTOMER_REQUIRED,
      amount: AMOUNT_REQUIRED,
    });
    const future = { ...empty, openedOn: "2026-12-01" };
    expect(debtProblems(future, TODAY).date).toBe(DATE_IN_FUTURE);
    const bad = {
      ...empty,
      customer: { name: "Christelle", existing: null, chosen: true },
      phone: "12",
    };
    expect(debtProblems(bad, TODAY).phone).toBe(PHONE_INVALID);
  });

  it("nouveau client sans téléphone, note vide : description par défaut", () => {
    const draft = {
      ...emptyDebt(TODAY),
      customer: { name: " Christelle Ngo ", existing: null, chosen: true },
      amount: 15_000,
    };
    expect(debtProblems(draft, TODAY)).toEqual({});
    expect(debtBody(draft, "id-1")).toEqual({
      id: "id-1",
      customer: { id: null, name: "Christelle Ngo", phone: null, kind: "individual" },
      amount: 15_000,
      opened_on: TODAY,
      description: DEFAULT_DEBT_NOTE,
    });
  });

  it("client existant : envoyé par son id ; note gardée", () => {
    const draft = {
      ...emptyDebt(TODAY),
      customer: pickOf(pickedOf(AMINATA)),
      amount: 2_000,
      openedOn: "2026-10-01",
      note: " tissu d'octobre ",
    };
    expect(debtBody(draft, "id-2")).toMatchObject({
      customer: { id: AMINATA.id, name: AMINATA.name, kind: "individual" },
      opened_on: "2026-10-01",
      description: "tissu d'octobre",
    });
  });

  it("contrôles contournés : erreur explicite, rien n'est envoyé", () => {
    expect(() => debtBody(emptyDebt(TODAY), "id")).toThrow(/montant/);
  });
});
