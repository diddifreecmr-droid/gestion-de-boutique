import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { HAOJUE_ID } from "../../testing/catalog";
import { renderApp } from "../../testing/renderApp";
import { plain } from "../../testing/renderSale";
import {
  BOULAI,
  NGAOUNDERE,
  transfer,
  transferServer,
  V2_MORE,
  V2_TRANSFERS,
} from "./transferFixtures";

beforeEach(() => {
  window.localStorage.clear();
});

const rows = (name: string) =>
  within(screen.getByRole("list", { name }))
    .getAllByRole("listitem")
    .map((row) => plain(row.textContent));

describe("Déplacements v2 — Motos (deplacements.md)", () => {
  it("gérant : tuile du Plus, nouveau déplacement limité au stock du départ, puis la liste", async () => {
    const server = transferServer("owner");
    const { user } = renderApp(V2_MORE, server.routes);
    await user.click(await screen.findByRole("button", { name: "Déplacements" }));
    expect(await screen.findByText("Aucun déplacement pour l'instant.")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Nouveau déplacement" }));
    const from = await screen.findByRole("radiogroup", { name: "De (départ)" });
    await user.click(within(from).getByRole("radio", { name: "Garoua-Boulaï" }));
    const to = screen.getByRole("radiogroup", { name: "Vers (arrivée)" });
    expect(within(to).queryByRole("radio", { name: "Garoua-Boulaï" })).toBeNull();
    await user.click(within(to).getByRole("radio", { name: "Ngaoundéré" }));

    await user.click(screen.getByRole("button", { name: "Ajouter un modèle" }));
    const dialog = within(await screen.findByRole("dialog", { name: "Ajouter un modèle" }));
    expect(rows("Modèles en stock")).toEqual([
      "Haojue HJ125À Garoua-Boulaï : 12 motos",
      "Haojue KA150À Garoua-Boulaï : 8 motos",
    ]);
    await user.click(dialog.getByRole("button", { name: /Haojue HJ125/ }));
    expect(screen.queryByRole("dialog")).toBeNull();

    const count = screen.getByLabelText("Nombre de motos — Haojue HJ125");
    await user.clear(count);
    await user.type(count, "14");
    await user.click(screen.getByRole("button", { name: "Valider le déplacement" }));
    expect(await screen.findByText("Pas plus de 12 : stock de Garoua-Boulaï.")).toBeVisible();
    expect(server.bodies).toEqual([]);

    await user.clear(count);
    await user.type(count, "3");
    await user.type(screen.getByLabelText("Note (facultatif)"), "camion de Moussa");
    const summary = within(screen.getByRole("region", { name: "À déplacer" }));
    expect(summary.getByText("3 motos")).toBeVisible();
    expect(summary.getByText("1 modèle · Garoua-Boulaï → Ngaoundéré")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Valider le déplacement" }));

    expect(await screen.findByText("Déplacement T-000001 enregistré")).toBeVisible();
    const [sent] = server.bodies as Record<string, unknown>[];
    expect(sent).toMatchObject({
      from_location_id: BOULAI,
      to_location_id: NGAOUNDERE,
      lines: [{ article_id: HAOJUE_ID, quantity: "3" }],
      note: "camion de Moussa",
    });
    expect(rows("En route")).toEqual([
      expect.stringMatching(/^Garoua-Boulaï → NgaoundéréT-000001 · 14\/12\/2026 · 3 motos/),
    ]);
    expect(server.stock[HAOJUE_ID]?.[BOULAI]).toBe(9);
  });

  it("recevoir en partie : pré-rempli à l'envoyé, le reste reste en route", async () => {
    const seeded = transfer();
    const server = transferServer("owner", [seeded, transfer({ id: "t2", number: "T-000009",
      status: "received", can_cancel: false })]); // prettier-ignore
    const { user } = renderApp(V2_TRANSFERS, server.routes);
    expect(await screen.findByRole("heading", { name: "En route" })).toBeVisible();
    expect(rows("Reçu")).toEqual([expect.stringMatching(/^Garoua-Boulaï → GarouaT-000009/)]);
    await user.click(screen.getByRole("button", { name: /T-000012/ }));

    const received = await screen.findByLabelText("Haojue HJ125");
    expect(received).toHaveValue("3");
    await user.clear(received);
    await user.type(received, "2");
    expect(
      screen.getByText(/Réception à Garoua : 2 motos sur 3 · 1 moto restera en route/),
    ).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Confirmer la réception" }));

    expect(await screen.findByText("Reçu en partie")).toBeVisible();
    expect(server.bodies).toEqual([
      { version: 1, lines: [{ article_id: HAOJUE_ID, quantity: "2" }] },
    ]);
    expect(screen.getByLabelText("Haojue HJ125")).toHaveValue("1");
    expect(screen.queryByRole("button", { name: "Annuler le déplacement" })).toBeNull();
  });

  it("annuler tant que rien n'est reçu : confirmation, puis « Annulé »", async () => {
    const server = transferServer("owner", [transfer()]);
    const { user } = renderApp(V2_TRANSFERS, server.routes);
    await user.click(await screen.findByRole("button", { name: /T-000012/ }));
    await user.click(await screen.findByRole("button", { name: "Annuler le déplacement" }));
    const dialog = within(await screen.findByRole("dialog"));
    expect(dialog.getByText(/reviennent dans le stock de Garoua-Boulaï/)).toBeVisible();
    await user.click(dialog.getByRole("button", { name: "Annuler le déplacement" }));
    expect(await screen.findByText("Annulé")).toBeVisible();
    expect(server.bodies).toEqual([{ version: 1 }]);
    expect(screen.queryByRole("button", { name: "Confirmer la réception" })).toBeNull();
  });

  it("comptable : entrée « Déplacements » de son Plus ; vendeur : ni tuile ni écran", async () => {
    const accountant = transferServer("accountant", [transfer({ can_cancel: false })]);
    const view = renderApp(V2_MORE, accountant.routes);
    await view.user.click(await screen.findByRole("button", { name: /^Déplacements/ }));
    expect(await screen.findByRole("heading", { name: "Déplacements" })).toBeVisible();
    expect(rows("En route")).toHaveLength(1);
    view.unmount();

    const seller = transferServer("seller");
    renderApp(V2_MORE, seller.routes);
    expect((await screen.findAllByRole("button", { name: /^Mon compte/ })).length).toBeGreaterThan(
      0,
    );
    expect(screen.queryByRole("button", { name: /Déplacements/ })).toBeNull();
  });

  it("vendeur à l'adresse des déplacements : renvoyé à l'accueil", async () => {
    const seller = transferServer("seller");
    const { router } = renderApp(V2_TRANSFERS, seller.routes);
    await screen.findByRole("main");
    await expect.poll(() => router.state.location.pathname).not.toContain("deplacements");
  });
});
