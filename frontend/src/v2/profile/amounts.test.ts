import { describe, expect, it } from "vitest";
import { amountText, countAmount, moneyPer, MOTO_NOUN, piecesAmount } from "./amounts";

const plain = (text: string) => text.replace(/\s/g, " ");

describe("quantités et prix v2 selon l'unité", () => {
  it("pièces : entier, singulier ou pluriel, signe des ventes sans stock", () => {
    expect(plain(piecesAmount("60.000"))).toBe("60 pièces");
    expect(plain(piecesAmount("1"))).toBe("1 pièce");
    expect(plain(piecesAmount("0.000"))).toBe("0 pièce");
    expect(plain(piecesAmount("-2.000"))).toMatch(/^.2 pièces$/);
    expect(() => piecesAmount("1.5")).toThrow(/non entier/);
  });

  it("mètre ou pièce selon l'unité servie ; unité inconnue refusée", () => {
    expect(plain(amountText("118.000", "METER"))).toBe("118 m");
    expect(plain(amountText("60.000", "PIECE"))).toBe("60 pièces");
    expect(plain(moneyPer(1500, "PIECE"))).toBe("1 500 FCFA/pièce");
    expect(plain(moneyPer(1500, "METER"))).toBe("1 500 FCFA/m");
    expect(() => amountText("1", "LITRE")).toThrow(/inconnue/);
  });

  it("motos (unité UNIT) : « 3 motos », « 1 moto », prix par moto", () => {
    expect(plain(amountText("3.000", "UNIT"))).toBe("3 motos");
    expect(plain(amountText("1", "UNIT"))).toBe("1 moto");
    expect(plain(countAmount("0", MOTO_NOUN))).toBe("0 moto");
    expect(plain(moneyPer(650000, "UNIT"))).toBe("650 000 FCFA/moto");
  });
});
