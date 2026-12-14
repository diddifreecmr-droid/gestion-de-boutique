import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import type { Purchase, PurchaseCreate } from "../../../core/gateways/purchasingContract";
import { json, type Call } from "../../../testing/fakeApi";
import { purchase } from "../../../testing/purchasing";
import { renderApp } from "../../../testing/renderApp";
import { saleServer } from "../../../testing/salesServer";
import { location } from "../../../testing/shopSettingsApi";
import { V2_PROFILES } from "../../profile/v2Profile";
import { API } from "../stockFixtures";
import { RECEPTION_LABEL } from "./ArrivalHeader";
import { chooseSupplier, plain, sentPurchase, V2_ARRIVAL } from "./arrivalFixtures";
import { RECEIVED_LABEL } from "./ArrivalLineCard";
import { MBARGA, MBASSI, PURCHASES, SUPPLIERS } from "./arrivalServer";
import { recordedText, VALIDATE_ARRIVAL, VALIDATE_LINE } from "./arrivalText";
import { arrivalVocab } from "./arrivalVocab";

beforeEach(() => {
  window.localStorage.clear();
});

const VOCAB = arrivalVocab(V2_PROFILES.motos);
const HJ = { id: "art-hj125-8", name: "Haojue HJ125-8" };

/** `POST /purchases` : les motos reçues entrent telles quelles en stock (unité UNIT). */
function recordMotos(call: Call): Response {
  const body = call.body as PurchaseCreate;
  const lines: Purchase["lines"] = body.lines.map((line) => ({
    article_id: line.article_id,
    quantity: line.quantity,
    unit: line.unit ?? "UNIT",
    stock_quantity: `${line.quantity}.000`,
    stock_unit: "UNIT",
    unit_price: 0,
    total: line.line_total ?? 0,
    line_total: line.line_total ?? 0,
    line_total_entered: true,
    fee_share: 0,
    final_unit_cost: 0,
  }));
  const total = lines.reduce((sum, line) => sum + line.line_total, 0);
  const shared = { fees: [], fees_total: 0, payments: [], article_count: lines.length };
  return json(
    201,
    purchase({ id: body.id ?? "p-new", number: "A-000021", lines, total, ...shared }),
  );
}

const PLACES = [
  location(),
  location({ id: "loc-boulai", name: "Dépôt Garoua-Boulaï", kind: "warehouse", display_order: 2 }),
  location({ id: "loc-ngaoundere", name: "Ngaoundéré", display_order: 3 }),
  location({ id: "loc-ancien", name: "Ancien dépôt", active: false, display_order: 4 }),
];

function openMotosArrival() {
  const server = saleServer("owner", {
    [SUPPLIERS]: json(200, { items: [MBARGA, MBASSI] }),
    [`GET ${API}/locations`]: json(200, { items: PLACES }),
    [PURCHASES]: recordMotos,
  });
  return renderApp(V2_ARRIVAL, server.routes);
}

describe("Nouvel arrivage v2 Motos (motos.md « Arrivage »)", () => {
  it("lieu de réception au choix (Garoua d'office), motos par modèle, POST en UNIT au lieu choisi", async () => {
    const { user, fake } = openMotosArrival();
    await chooseSupplier(user, "Mba", "Éts Mbarga");
    const places = screen.getByRole("radiogroup", { name: RECEPTION_LABEL });
    const chips = within(places)
      .getAllByRole("radio")
      .map((chip) => chip.textContent);
    expect(chips).toEqual(["Garoua", "Dépôt Garoua-Boulaï", "Ngaoundéré"]);
    expect(within(places).getByRole("radio", { name: "Garoua" })).toBeChecked();
    await user.click(within(places).getByRole("radio", { name: "Ngaoundéré" }));

    await user.click(screen.getByRole("button", { name: VOCAB.addItem }));
    const dialog = await screen.findByRole("dialog", { name: VOCAB.addItem });
    await user.type(within(dialog).getByLabelText("Nom ou référence de l'article"), "hj125");
    const found = await within(dialog).findByRole(
      "list",
      { name: "Articles trouvés" },
      { timeout: 3000 },
    );
    await user.click(within(found).getByRole("button", { name: new RegExp(HJ.name) }));
    const card = within(screen.getByRole("region", { name: HJ.name }));
    await user.type(card.getByLabelText(RECEIVED_LABEL), "3");
    await user.type(card.getByLabelText("Prix du lot"), "1950000");
    await user.click(card.getByRole("button", { name: VALIDATE_LINE }));
    const rows = screen.getByRole("list", { name: VOCAB.linesLabel });
    expect(plain(rows.textContent)).toContain("3 motos");
    expect(plain(screen.getByText(/Reçu à Ngaoundéré/).textContent)).toContain("Reçu à Ngaoundéré");

    await user.click(screen.getByRole("button", { name: VALIDATE_ARRIVAL }));
    expect(await screen.findByText(/Arrivage enregistré/)).toBeInTheDocument();
    const body = sentPurchase(fake.calls);
    expect(body.location_id).toBe("loc-ngaoundere");
    expect(body.lines).toEqual([
      { article_id: HJ.id, quantity: "3", unit: "UNIT", line_total: 1950000 },
    ]);
    expect(plain(recordedText(1, "3.000", "UNIT"))).toBe("Arrivage enregistré : 1 modèle, 3 motos");
  });

  it("mots de l'arrivage Motos : modèles comptés en motos, coût par moto", () => {
    expect(VOCAB.addItem).toBe("Ajouter un modèle");
    expect(VOCAB.createLabel("DS150")).toBe("Nouveau modèle ? Créer la fiche « DS150 »");
    expect(VOCAB.finalCostTitle).toBe("Coût par moto, coûts compris");
    expect(plain(VOCAB.quantityText(30))).toBe("3 motos");
    // Prêt-à-porter inchangé : « l'article », « à la pièce ».
    const apparel = arrivalVocab(V2_PROFILES.apparel);
    expect(apparel.validateFirst).toBe("Validez d'abord l'article en cours.");
    expect(apparel.finalCostTitle).toBe("Coût à la pièce, coûts compris");
  });
});
