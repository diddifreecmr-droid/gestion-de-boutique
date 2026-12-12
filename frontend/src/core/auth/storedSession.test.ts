import { describe, expect, it } from "vitest";
import type { parseMe } from "./me";
import { clearStoredSession, readCachedSession, storeSession, storeToken } from "./storedSession";

const NOW = Date.parse("2026-12-12T10:00:00Z");
const TOKEN = { value: "jeton", expiresAt: NOW + 60_000 };
const ME = { userId: "u1" } as unknown as ReturnType<typeof parseMe>;

describe("session gardée pour la reprise hors ligne (specs § 7.2)", () => {
  it("rend la session gardée tant que le jeton est valide", () => {
    storeSession(TOKEN, ME);
    expect(readCachedSession(NOW)).toEqual({ token: TOKEN, me: ME });
    expect(readCachedSession(TOKEN.expiresAt)).toBeNull();
  });

  it("un jeton gardé sans profil (me: null) ne restaure rien", () => {
    storeToken(TOKEN);
    expect(readCachedSession(NOW)).toBeNull();
  });

  it("un nouveau jeton garde le profil déjà enregistré", () => {
    storeSession(TOKEN, ME);
    const fresh = { value: "neuf", expiresAt: NOW + 120_000 };
    storeToken(fresh);
    expect(readCachedSession(NOW)).toEqual({ token: fresh, me: ME });
  });

  it("valeur illisible ou effacée : aucune session", () => {
    localStorage.setItem("boutique-session-v1", "{pas du json");
    expect(readCachedSession(NOW)).toBeNull();
    storeSession(TOKEN, ME);
    clearStoredSession();
    expect(readCachedSession(NOW)).toBeNull();
  });
});
