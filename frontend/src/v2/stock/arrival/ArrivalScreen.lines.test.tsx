import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { axeViolations } from "../../../testing/axe";
import { json } from "../../../testing/fakeApi";
import { FABRICS as FABRICS_URL, fabricColor, V2_STOCK } from "../stockFixtures";
import {
  addButton,
  addFabric,
  card,
  chooseSupplier,
  linesList,
  MBARGA,
  money,
  NEW_SUPPLIER,
  openArrival,
  plain,
  priceField,
  searchDialog,
  sentPurchase,
  validateArrival,
} from "./arrivalFixtures";
import { createFabricLabel, recordedText, VALIDATE_FIRST, VALIDATE_LINE } from "./arrivalText";
import { CREATE_AND_ADD, NEW_FABRIC_TITLE } from "./NewFabricPanel";
import { supplier } from "../../../testing/purchasing";

beforeEach(() => {
  window.localStorage.clear();
});
// Parcours longs (recherche avec pause de 0,3 s, plusieurs cartes) : marge sous charge.
vi.setConfig({ testTimeout: 15_000 });

const isBefore = (a: HTMLElement, b: HTMLElement) =>
  (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
const rowTexts = () =>
  within(linesList())
    .getAllByRole("listitem")
    .map((row) => plain(row.textContent));

describe("Nouvel arrivage v2 — fournisseur et tissus (parcours Stock, étapes 1 à 3)", () => {
  it("fournisseur proposé, carte EN HAUT, prix du lot → line_total, retour avec le bandeau", async () => {
    const { user, container } = openArrival("owner");
    await chooseSupplier(user, "Mba", "Éts Mbarga");
    expect(screen.getByLabelText("Fournisseur")).toHaveValue("Éts Mbarga");
    await user.type(screen.getByLabelText("N° du bon (facultatif)"), "BL-2026-09");

    await addFabric(user, "tergal", "Tergal — Gris");
    expect(screen.queryByRole("dialog")).toBeNull();
    const tergal = card("Tergal — Gris");
    expect(plain(tergal.getByText(/^Stock à/).textContent)).toBe(
      "Stock à Boutique : 105 m (≈ 3 rouleaux)",
    );
    expect(tergal.getByRole("radio", { name: "Au mètre" })).toHaveAttribute("aria-checked", "true");
    expect(tergal.getByRole("radio", { name: /^En rouleaux \(30\sm\)$/ })).toBeVisible();
    expect(addButton()).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByText(VALIDATE_FIRST)).toBeVisible();
    // L'en-tête se replie en une ligne dès qu'un tissu est ajouté (Figma S3).
    expect(screen.getByRole("button", { name: /Éts Mbarga/ })).toHaveTextContent("Bon BL-2026-09");

    await user.type(screen.getByLabelText("Quantité reçue"), "60");
    await user.type(priceField("Prix du lot"), "63000");
    expect(plain(tergal.getByText("Coût d'achat").closest("p")?.textContent ?? "")).toBe(
      `Coût d'achat${money(1050)}/m (vente ${money(1500)}/m)${money(63_000)}`,
    );
    expect(await axeViolations(container)).toEqual([]);
    await user.click(tergal.getByRole("button", { name: VALIDATE_LINE }));
    expect(screen.queryByRole("region", { name: "Tergal — Gris" })).toBeNull();
    expect(rowTexts()).toEqual([`Tergal — Gris60 m · ${money(1050)}/m${money(63_000)}`]);
    expect(addButton()).not.toHaveAttribute("aria-disabled");
  });

  it("2e tissu EN HAUT des lignes ; carte complète validée d'office ; retour avec le bandeau", async () => {
    const { user, fake, router } = openArrival("owner");
    await chooseSupplier(user, "Mba", "Éts Mbarga");
    await user.type(screen.getByLabelText("N° du bon (facultatif)"), "BL-2026-09");
    await addFabric(user, "tergal", "Tergal — Gris");
    await user.type(screen.getByLabelText("Quantité reçue"), "60");
    await user.type(priceField("Prix du lot"), "63000");
    await user.click(card("Tergal — Gris").getByRole("button", { name: VALIDATE_LINE }));

    // 2e tissu (au mètre seulement : pas de bascule) : sa carte s'ouvre au-dessus des lignes.
    await addFabric(user, "wax", "Wax — Rouge");
    const wax = screen.getByRole("region", { name: "Wax — Rouge" });
    expect(isBefore(wax, linesList())).toBe(true);
    expect(within(wax).queryByRole("radiogroup")).toBeNull();
    await user.type(screen.getByLabelText("Quantité reçue"), "90");
    await user.type(priceField("Prix du lot"), "150000");
    expect(plain(screen.getByText("Coût total du bon").closest("p")?.textContent ?? "")).toBe(
      `Coût total du bon2 tissus · 150 m${money(213_000)}`,
    );

    // Carte complète : validée d'office par « Valider l'arrivage ».
    await user.click(validateArrival());
    expect(await screen.findByText(plain(recordedText(2, "150.000")))).toBeVisible();
    expect(router.state.location.pathname).toBe(V2_STOCK);
    const sent = sentPurchase(fake.calls);
    expect(sent).toMatchObject({
      supplier_id: MBARGA.id,
      invoice_ref: "BL-2026-09",
      purchase_date: null,
      fees: [],
      payments: [{ amount: 213_000, mode_id: "pm-cash", reference: null }],
      confirm_price_gap: false,
    });
    expect(sent.lines).toEqual([
      { article_id: "art-wax-rouge", quantity: "90", unit: "METER", line_total: 150_000 },
      { article_id: "art-tergal-gris", quantity: "60", unit: "METER", line_total: 63_000 },
    ]);
    expect(typeof sent.id).toBe("string");
  });

  it("nouveau fournisseur créé en ligne ; « En rouleaux » : rouleaux envoyés en PIECE", async () => {
    const nana = supplier({ id: "sup-nana", name: "Nana Tissus", phone: null, city: null });
    const { user, fake } = openArrival("owner", { [NEW_SUPPLIER]: json(201, nana) });
    await chooseSupplier(user, "Nana Tissus", "Ajouter « Nana Tissus »");
    expect(await screen.findByLabelText("Fournisseur")).toHaveValue("Nana Tissus");
    const created = fake.calls.find((call) => `${call.method} ${call.url}` === NEW_SUPPLIER);
    expect(created?.body).toMatchObject({ name: "Nana Tissus" });

    await addFabric(user, "tergal", "Tergal — Gris");
    const tergal = card("Tergal — Gris");
    await user.click(tergal.getByRole("radio", { name: /^En rouleaux \(30\sm\)$/ }));
    await user.click(tergal.getByRole("button", { name: "Rouleaux : plus un" }));
    await user.type(priceField("Prix du lot"), "126000");
    expect(tergal.getByText(`${money(2100)}/m (vente ${money(1500)}/m)`)).toBeVisible();
    await user.click(tergal.getByRole("button", { name: VALIDATE_LINE }));
    expect(rowTexts()).toEqual([
      `Tergal — Gris2 rouleaux (60 m) · ${money(2100)}/m${money(126_000)}`,
    ]);
    await user.click(validateArrival());
    await screen.findByText(plain(recordedText(1, "60.000")));
    expect(sentPurchase(fake.calls)).toMatchObject({
      supplier_id: "sup-nana",
      lines: [{ article_id: "art-tergal-gris", quantity: "2", unit: "PIECE", line_total: 126_000 }],
    });
  });

  it("tissu introuvable : « Créer la fiche » pré-remplie, retour avec la carte ouverte", async () => {
    const { user } = openArrival("owner", {
      [FABRICS_URL]: json(201, { fabric: "Velours", items: [fabricColor("Velours", "Vert")] }),
    });
    await chooseSupplier(user, "Mba", "Éts Mbarga");
    await user.click(addButton());
    const dialog = await searchDialog();
    await user.type(within(dialog).getByLabelText("Nom ou référence de l'article"), "velours");
    expect(
      await within(dialog).findByText(/Aucun article ne correspond/, {}, { timeout: 3000 }),
    ).toBeVisible();
    await user.click(within(dialog).getByRole("button", { name: createFabricLabel("velours") }));

    const form = within(screen.getByRole("region", { name: NEW_FABRIC_TITLE }));
    expect(form.getByLabelText("Tissu")).toHaveValue("Velours");
    await user.type(form.getByLabelText("Couleur"), "Vert");
    await user.type(form.getByLabelText(/^Longueur du rouleau/), "30");
    await user.type(form.getByLabelText(/^Prix de vente au mètre/), "1500");
    await user.click(form.getByRole("button", { name: CREATE_AND_ADD }));

    const velours = within(await screen.findByRole("region", { name: "Velours — Vert" }));
    expect(velours.getByText("Stock : 0 m (fiche créée à l'instant)")).toBeVisible();
    expect(velours.getByRole("radio", { name: /^En rouleaux \(30\sm\)$/ })).toBeVisible();
    expect(screen.queryByRole("region", { name: NEW_FABRIC_TITLE })).toBeNull();
  });

  it("vendeur : renvoyé à la liste du stock", async () => {
    const { router } = openArrival("seller");
    await screen.findByRole("heading", { name: "Stock" });
    expect(router.state.location.pathname).toBe(V2_STOCK);
  });
});
