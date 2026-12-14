import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { renderApp } from "../../../testing/renderApp";
import { V2_PROFILES } from "../../profile/v2Profile";
import { apparelArrivalRoutes, CHEMISE } from "./arrivalApparel";
import { chooseSupplier, money, plain, sentPurchase, V2_ARRIVAL } from "./arrivalFixtures";
import { RECEIVED_LABEL } from "./ArrivalLineCard";
import { recordedText, VALIDATE_ARRIVAL, VALIDATE_LINE } from "./arrivalText";
import { arrivalVocab } from "./arrivalVocab";

beforeEach(() => {
  window.localStorage.clear();
});

const VOCAB = arrivalVocab(V2_PROFILES.apparel);

describe("Nouvel arrivage v2 Prêt-à-porter (pret-a-porter.md « Arrivage » ; Figma S3)", () => {
  it("article à la pièce : nombre de pièces + prix du lot, coût à la pièce, POST /purchases en pièces", async () => {
    const { user, fake } = renderApp(V2_ARRIVAL, apparelArrivalRoutes());
    await chooseSupplier(user, "Mba", "Éts Mbarga");
    expect(screen.getByText(VOCAB.noItemYet)).toBeVisible();
    await user.click(screen.getByRole("button", { name: VOCAB.addItem }));
    const dialog = await screen.findByRole("dialog", { name: VOCAB.addItem });
    await user.type(within(dialog).getByLabelText("Nom ou référence de l'article"), "chemise");
    const found = await within(dialog).findByRole(
      "list",
      { name: "Articles trouvés" },
      { timeout: 3000 },
    );
    expect(within(dialog).getByText(VOCAB.createLabel("Chemise"))).toBeInTheDocument();
    await user.click(within(found).getByRole("button", { name: new RegExp(CHEMISE.name) }));

    const card = within(screen.getByRole("region", { name: CHEMISE.name }));
    expect(card.queryByRole("radio", { name: "Au mètre" })).toBeNull();
    await user.type(card.getByLabelText(RECEIVED_LABEL), "1,5");
    expect(card.getByText(/nombre entier/)).toBeVisible();
    await user.clear(card.getByLabelText(RECEIVED_LABEL));
    await user.type(card.getByLabelText(RECEIVED_LABEL), "60");
    await user.type(card.getByLabelText("Prix du lot"), "63000");
    expect(plain(card.getByText(/^Quantité et prix|vente/).textContent)).toBe(
      `${money(1050)}/pièce (vente ${money(1500)}/pièce)`,
    );
    await user.click(card.getByRole("button", { name: VALIDATE_LINE }));

    const rows = screen.getByRole("list", { name: VOCAB.linesLabel });
    expect(plain(rows.textContent)).toBe(
      `${CHEMISE.name}60 pièces · ${money(1050)}/pièce${money(63000)}`,
    );
    expect(screen.getByText(/^1 article · /)).toHaveTextContent(/1 article · 60\s+pièces/);

    await user.click(screen.getByRole("button", { name: VALIDATE_ARRIVAL }));
    expect(await screen.findByText(/Arrivage enregistré/)).toBeInTheDocument();
    const body = sentPurchase(fake.calls);
    expect(body.lines).toEqual([
      { article_id: CHEMISE.id, quantity: "60", unit: "PIECE", line_total: 63000 },
    ]);
    expect(plain(recordedText(1, "60.000", "PIECE"))).toBe(
      "Arrivage enregistré : 1 article, 60 pièces",
    );
  });
});
