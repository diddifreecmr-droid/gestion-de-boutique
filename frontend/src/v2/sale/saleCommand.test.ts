import { describe, expect, it } from "vitest";
import type { PaymentMode } from "../../core/gateways/catalogContract";
import { WX } from "../../testing/textileSale";
import { resolveModes } from "./saleCommand";
import { derivedUnitPrice, lineIssues, newV2Line, PRICE_EMPTY, type V2Line } from "./saleDraft";
import { LENGTH_EMPTY } from "../../features/sales/textile";

const mode = (id: string, name: string, family: PaymentMode["family"]): PaymentMode => ({
  id,
  name,
  family,
  reference_required: false,
  active: true,
  display_order: 1,
  version: 1,
});

const line = (changes: Partial<V2Line> = {}): V2Line => ({
  ...newV2Line(
    {
      id: WX.id,
      name: WX.name,
      sale_mode: "meter",
      unit_label: "mètre",
      base_price: 2500,
      min_price: null,
      available: "54.9",
      sells_without_stock: true,
      piece: { length_m: "5.49", base_price: 13_000, min_price: null },
      piece_length_m: "5.49",
    },
    "meter",
  ),
  ...changes,
});

describe("resolveModes (famille de mode, T2)", () => {
  it("Espèces : le mode nommé « Espèces » ; Mobile Money : celui nommé ainsi, sinon le premier", () => {
    const modes = [
      mode("c2", "Caisse", "cash"),
      mode("c1", "Espèces", "cash"),
      mode("om", "Orange Money", "mobile_money"),
      mode("mm", "Mobile Money", "mobile_money"),
    ];
    expect(resolveModes(modes)).toEqual({ cash: modes[1], mobileMoney: modes[3] });
    expect(resolveModes(modes.slice(0, 3)).mobileMoney).toBe(modes[2]);
    expect(resolveModes(modes.slice(0, 2)).mobileMoney).toBeNull();
  });

  it("sans mode espèces : erreur explicite", () => {
    expect(() => resolveModes([mode("om", "Orange Money", "mobile_money")])).toThrow(/espèces/);
  });
});

describe("ligne v2 : manques et prix dérivé", () => {
  it("longueur vide puis prix vide ; total tapé → prix au mètre arrondi demi vers le haut", () => {
    expect(lineIssues(line())).toEqual({ length: LENGTH_EMPTY });
    expect(lineIssues(line({ length: "3", unitPrice: null }))).toEqual({ price: PRICE_EMPTY });
    const totalled = line({ length: "3", priceKind: "total", total: 10_000 });
    expect(lineIssues(totalled)).toEqual({});
    expect(derivedUnitPrice(totalled)).toBe(3333);
    expect(derivedUnitPrice(line({ priceKind: "total", total: 10_000 }))).toBeNull();
  });
});
