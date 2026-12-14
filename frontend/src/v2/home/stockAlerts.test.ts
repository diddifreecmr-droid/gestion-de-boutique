import { describe, expect, it } from "vitest";
import { COLUMNS, GAROUA, NGAOUNDERE, stockRow } from "../../testing/stock";
import { watchOf } from "./stockAlerts";

/** Un modèle : `garoua` motos au lieu de vente, `depot` au dépôt ; total « ok » pour le serveur. */
const moto = (name: string, garoua: string, depot: string) =>
  stockRow("owner", {
    article_id: `art-${name}`,
    display_name: name,
    cells: [
      { location_id: GAROUA, sellable: garoua, damaged: "0" },
      { location_id: NGAOUNDERE, sellable: depot, damaged: "0" },
    ],
    total: String(Number(garoua) + Number(depot)),
    stock_status: "ok",
    alert_threshold: "2",
  });

const matrix = {
  locations: COLUMNS,
  items: [moto("HJ125", "0", "5"), moto("KA150", "1", "4"), moto("Nanfang", "3", "0")],
};

describe("« Stock à surveiller » de l'accueil v2", () => {
  it("Motos : le stock de Garoua seul (lieu de vente), pas le total des lieux", () => {
    const watch = watchOf(matrix, true);
    expect(watch.lines.map((line) => [line.name, line.total, line.status])).toEqual([
      ["HJ125", "0", "out"],
      ["KA150", "1", "low"],
    ]);
    expect(watch.out).toBe(1);
  });

  it("Textile, Prêt-à-porter : toute la boutique, pastille du serveur", () => {
    expect(watchOf(matrix)).toEqual({ lines: [], out: 0 });
  });
});
