import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { SecretField } from "./SecretField";

describe("SecretField", () => {
  it("masqué par défaut ; « Afficher le mot de passe » montre la saisie, « Masquer » la recache", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event: Event) => {
      event.preventDefault();
    });
    render(
      <form
        onSubmit={(event) => {
          onSubmit(event.nativeEvent);
        }}
      >
        <SecretField label="Mot de passe" secretName="le mot de passe" defaultValue="secret-123" />
      </form>,
    );
    const input = screen.getByLabelText("Mot de passe");
    expect(input).toHaveAttribute("type", "password");

    const show = screen.getByRole("button", { name: "Afficher le mot de passe" });
    expect(show).toHaveAttribute("aria-pressed", "false");
    await user.click(show);
    expect(input).toHaveAttribute("type", "text");
    expect(input).toHaveValue("secret-123");

    const hide = screen.getByRole("button", { name: "Masquer le mot de passe" });
    expect(hide).toHaveAttribute("aria-pressed", "true");
    await user.click(hide);
    expect(input).toHaveAttribute("type", "password");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("refuse un nom de secret vide (fail-fast)", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(() => render(<SecretField label="Code" secretName=" " />)).toThrow(/secretName/);
  });
});
