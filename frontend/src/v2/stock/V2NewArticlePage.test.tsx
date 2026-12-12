import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { axeViolations } from "../../testing/axe";
import { apiError, json } from "../../testing/fakeApi";
import { plain } from "../../testing/renderSale";
import { SAVE_LABEL } from "./NewArticleForm";
import { COLOR_REQUIRED, FABRIC_REQUIRED, PRICE_REQUIRED } from "./newArticleDraft";
import {
  colorsUrl,
  FABRICS,
  fabricColor,
  matrix,
  openV2Stock,
  ROWS,
  STOCK,
  V2_STOCK,
} from "./stockFixtures";
import { CREATED_TITLE, REUSED_FABRIC_HINT, STOCK_ZERO_HINT } from "./StockScreen";
import { OWNER_ONLY } from "./V2NewArticlePage";

beforeEach(() => {
  window.localStorage.clear();
});

const FORM = `${V2_STOCK}/nouvel-article`;
const TERGAL = { name: "Tergal — Gris", status: "ok", total: "0.000" } as const;

const form = () => within(screen.getByRole("form", { name: "Nouvel article" }));
/** Le message « Article enregistré » (une région `status` ; les toasts en ont une autre, vide). */
async function createdMessage(): Promise<HTMLElement> {
  const title = await screen.findByText(`${CREATED_TITLE} : Tergal — Gris`);
  const status = title.closest("[role='status']");
  if (status === null) throw new Error("Le message n'est pas une région status");
  return status as HTMLElement;
}
/** Le refus du serveur (une alerte ; les champs du formulaire portent leurs propres alertes). */
async function serverAlert(text: string): Promise<HTMLElement> {
  const message = await screen.findByText(text, { exact: false });
  const alert = message.closest("[role='alert']");
  if (alert === null) throw new Error("Le refus du serveur n'est pas annoncé (role=alert)");
  return alert as HTMLElement;
}
async function fillTergal(user: ReturnType<typeof openV2Stock>["user"]) {
  await user.type(await screen.findByLabelText("Tissu"), "Tergal");
  await user.type(form().getByLabelText("Couleur"), "Gris");
  await user.type(form().getByLabelText(/^Longueur du rouleau/), "30");
  await user.type(form().getByLabelText(/^Prix de vente au mètre/), "1500");
  await user.type(form().getByLabelText(/^Alerte stock bas/), "20");
}

describe("« Ajouter un article » v2 (parcours Stock, étape 6 ; Figma S6 / S6 bis)", () => {
  it("nouveau tissu : création, retour à la liste avec le message et l'article à 0", async () => {
    const { user, fake, router, container } = openV2Stock(
      "owner",
      {
        [FABRICS]: json(201, { fabric: "Tergal", items: [fabricColor("Tergal", "Gris")] }),
        [STOCK]: json(200, matrix("owner", [...ROWS, TERGAL])),
      },
      FORM,
    );
    await fillTergal(user);
    expect(await axeViolations(container)).toEqual([]);
    await user.click(form().getByRole("button", { name: SAVE_LABEL }));

    const sent = fake.calls.find((call) => `${call.method} ${call.url}` === FABRICS);
    expect(sent?.body).toEqual({
      fabric: "Tergal",
      colors: ["Gris"],
      roll_length_m: "30",
      meter_only: false,
      alert_threshold: "20",
      base_price: 1500,
    });
    const status = await createdMessage();
    expect(plain(status.textContent)).toBe(`${CREATED_TITLE} : Tergal — Gris${STOCK_ZERO_HINT}`);
    expect(router.state.location.pathname).toBe(V2_STOCK);
    const rows = within(await screen.findByRole("list", { name: "Couleurs du tissu Tergal" }));
    expect(rows.getByRole("button", { name: /^Gris/ })).toHaveTextContent("0 m");
  });

  it("tissu déjà en boutique : la couleur lui est ajoutée et reprend ses réglages", async () => {
    const { user, fake } = openV2Stock(
      "owner",
      {
        [FABRICS]: apiError(409, "DUPLICATE", "Ce tissu existe déjà", {
          existing_id: "art-Tergal-Noir",
          existing_name: "Tergal — Noir",
          constraint: "article_fabric",
        }),
        [colorsUrl("Tergal")]: json(201, {
          fabric: "Tergal",
          items: [fabricColor("Tergal", "Noir"), fabricColor("Tergal", "Gris")],
        }),
        [STOCK]: json(200, matrix("owner", [...ROWS, TERGAL])),
      },
      FORM,
    );
    await fillTergal(user);
    await user.click(form().getByRole("button", { name: SAVE_LABEL }));
    const status = await createdMessage();
    expect(plain(status.textContent)).toBe(`${CREATED_TITLE} : Tergal — Gris${REUSED_FABRIC_HINT}`);
    const added = fake.calls.find((call) => `${call.method} ${call.url}` === colorsUrl("Tergal"));
    expect(added?.body).toEqual({ colors: ["Gris"] });
  });

  it("champs manquants : erreurs sous les champs, rien n'est envoyé", async () => {
    const { user, fake } = openV2Stock("owner", {}, FORM);
    await user.click(await screen.findByRole("button", { name: SAVE_LABEL }));
    expect(form().getByText(FABRIC_REQUIRED)).toBeVisible();
    expect(form().getByText(COLOR_REQUIRED)).toBeVisible();
    expect(form().getByText(PRICE_REQUIRED)).toBeVisible();
    expect(fake.count(FABRICS)).toBe(0);
  });

  it("refus du serveur : message annoncé (role=alert), la saisie reste", async () => {
    const { user, router } = openV2Stock(
      "owner",
      { [FABRICS]: apiError(500, "INTERNAL", "Panne du catalogue") },
      FORM,
    );
    await fillTergal(user);
    await user.click(form().getByRole("button", { name: SAVE_LABEL }));
    expect(await serverAlert("Panne du catalogue")).toBeVisible();
    expect(router.state.location.pathname).toBe(FORM);
    expect(form().getByLabelText("Tissu")).toHaveValue("Tergal");
  });

  it("couleur déjà existante : le refus nomme l'article", async () => {
    const { user } = openV2Stock(
      "owner",
      {
        [FABRICS]: apiError(409, "DUPLICATE", "Cet article existe déjà", {
          existing_id: "art-Tergal-Gris",
          existing_name: "Tergal — Gris",
          constraint: "article_name",
        }),
      },
      FORM,
    );
    await fillTergal(user);
    await user.click(form().getByRole("button", { name: SAVE_LABEL }));
    expect(await serverAlert("Cet article existe déjà : Tergal — Gris")).toBeVisible();
  });

  it("vendeur : phrase claire, aucun formulaire", async () => {
    openV2Stock("seller", {}, FORM);
    expect(await screen.findByText(OWNER_ONLY)).toBeVisible();
    expect(screen.queryByRole("form")).toBeNull();
  });
});
