import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { saleReceipt } from "../../../testing/receipts";
import { ReceiptDocument } from "./ReceiptDocument";

describe("reçu — « Détail » libre d'une ligne (Prêt-à-porter)", () => {
  it("imprimé sous l'article quand il est saisi ; absent sinon", () => {
    const base = saleReceipt();
    const [line] = base.lines;
    if (line === undefined) throw new Error("Reçu sans ligne");
    const shirt = { ...line, article_name: "Chemise homme", details: [], note: "2 M, 1 L" };
    const { unmount } = render(<ReceiptDocument receipt={{ ...base, lines: [shirt] }} />);
    expect(screen.getByText("2 M, 1 L")).toBeVisible();
    unmount();
    render(<ReceiptDocument receipt={{ ...base, lines: [{ ...shirt, note: null }] }} />);
    expect(screen.queryByText("2 M, 1 L")).toBeNull();
  });
});
