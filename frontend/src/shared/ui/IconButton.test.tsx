import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { X } from "lucide-react";
import { describe, expect, it, vi } from "vitest";
import { IconButton } from "./IconButton";

describe("IconButton (design-system § 6.1)", () => {
  it("porte son nom complet, cible 48 px, et agit au clic", async () => {
    const onClick = vi.fn();
    render(<IconButton label="Retirer Wax" icon={X} onClick={onClick} />);
    const button = screen.getByRole("button", { name: "Retirer Wax" });
    expect(button).toHaveAttribute("title", "Retirer Wax");
    expect(button).toHaveClass("size-(--control-md)");
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("refuse un nom vide : jamais une icône muette", () => {
    expect(() => render(<IconButton label=" " icon={X} onClick={() => undefined} />)).toThrow(
      "label ne peut pas être vide",
    );
  });
});
