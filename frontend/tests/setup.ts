import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(() => {
  cleanup();
  // Stockage de l'appareil propre à chaque test : profils gardés, session gardée pour la reprise
  // hors ligne, caches de vente. Sans cela, un test connecté laisse une session qu'un test
  // suivant « restaure » au lieu de voir l'erreur réseau attendue.
  if (typeof window !== "undefined") window.localStorage.clear();
});
