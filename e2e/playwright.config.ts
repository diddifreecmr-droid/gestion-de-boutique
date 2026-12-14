/**
 * Playwright — recette Lot 1 (docs/recette-lot1.md § 5, specs.md § 12.1).
 *
 * Deux serveurs **jetables** démarrés pour la session et arrêtés à la fin :
 * - backend FastAPI sur 127.0.0.1:8100, `ENVIRONMENT=test`, persistance mémoire, secret JWT
 *   aléatoire tiré à chaque lancement (jamais écrit sur disque) ;
 * - frontend Vite sur 127.0.0.1:5273, configuration du frontend réutilisée avec un proxy
 *   `/api` vers 8100 (servers/vite.e2e.config.mjs) ;
 * - frontend Vite de l'app Prêt-à-porter (`--mode apparel`) sur 127.0.0.1:5274, même
 *   configuration, pour le seul projet `v2-apparel` (tests/v2-apparel/) ;
 * - frontend Vite de l'app Motos (`--mode motos`) sur 127.0.0.1:5275, pour le seul projet
 *   `v2-motos` (tests/v2-motos/).
 * Un serveur déjà présent sur ces ports fait échouer le lancement (aucune réutilisation).
 */
import { randomBytes } from "node:crypto";
import { defineConfig } from "@playwright/test";
import {
  API_PREFIX,
  APPAREL_FRONTEND_PORT,
  APPAREL_FRONTEND_URL,
  BACKEND_PORT,
  BACKEND_URL,
  FRONTEND_PORT,
  FRONTEND_URL,
  MOBILE_ONLY,
  MOTOS_FRONTEND_PORT,
  MOTOS_FRONTEND_URL,
  SEED_FILE,
  UV_BIN,
} from "./support/env";

const CI = Boolean(process.env["CI"]);

/** Secret de session des tests : 48 octets aléatoires, différent à chaque lancement. */
const jwtSecret = randomBytes(48).toString("base64url");

/** Contexte commun (recette § 5) : français, fuseau de Douala. */
const common = { browserName: "chromium", locale: "fr-FR", timezoneId: "Africa/Douala" } as const;

/** Téléphone d'entrée de gamme (CDC § 21) : viewport de référence de la recette. */
const mobile = {
  ...common,
  viewport: { width: 360, height: 800 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
} as const;

/** Parcours de l'app Prêt-à-porter : servis par leur propre frontend (mode apparel). */
const APPAREL_TESTS = /[\\/]v2-apparel[\\/]/;
/** Parcours de l'app Motos : servis par leur propre frontend (mode motos). */
const MOTOS_TESTS = /[\\/]v2-motos[\\/]/;
/** Les projets de l'app Textile ne jouent ni le Prêt-à-porter ni les Motos. */
const OTHER_APPS = [APPAREL_TESTS, MOTOS_TESTS];

/** Frontend Vite d'une app (`mode`) sur `port`, proxy `/api` vers le backend jetable. */
function frontend(name: string, mode: string, port: number, url: string) {
  return {
    name,
    command: `node node_modules/vite/bin/vite.js --mode ${mode} --config ../e2e/servers/vite.e2e.config.mjs`,
    cwd: "../frontend",
    url: `${url}/connexion`,
    reuseExistingServer: false,
    timeout: 120_000,
    stdout: "pipe" as const,
    stderr: "pipe" as const,
    env: {
      E2E_FRONTEND_PORT: String(port),
      E2E_BACKEND_PORT: String(BACKEND_PORT),
      VITE_API_BASE: "/api",
    },
  };
}

export default defineConfig({
  testDir: "./tests",
  outputDir: "./test-results",
  fullyParallel: true,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  ...(CI ? { workers: 2 } : {}),
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: [
    ["list"],
    ["html", { outputFolder: "./playwright-report", open: "never" }],
  ],
  use: {
    baseURL: FRONTEND_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "mobile-360",
      testIgnore: OTHER_APPS,
      use: mobile,
    },
    {
      // Propriétaire sur ordinateur (focus clavier, A11Y-04).
      name: "desktop-1280",
      testIgnore: OTHER_APPS,
      grepInvert: new RegExp(MOBILE_ONLY),
      use: { ...common, viewport: { width: 1280, height: 800 } },
    },
    {
      // App Prêt-à-porter (v2 en pièces), téléphone seulement : un frontend de plus, RAM comptée.
      name: "v2-apparel",
      testMatch: APPAREL_TESTS,
      use: { ...mobile, baseURL: APPAREL_FRONTEND_URL },
    },
    {
      // App Motos (v2 : une moto par ligne, stock par lieu), téléphone seulement.
      name: "v2-motos",
      testMatch: MOTOS_TESTS,
      use: { ...mobile, baseURL: MOTOS_FRONTEND_URL },
    },
  ],
  webServer: [
    {
      name: "backend",
      // Amorçage dans le processus (mémoire) : servers/seeded_backend.py, comptes écrits dans SEED_FILE.
      command: `"${UV_BIN}" run --frozen python ../e2e/servers/seeded_backend.py --port ${String(BACKEND_PORT)} --seed-file "${SEED_FILE}"`,
      cwd: "../backend",
      url: `${BACKEND_URL}${API_PREFIX}/health`,
      reuseExistingServer: false,
      timeout: 120_000,
      stdout: "pipe",
      stderr: "pipe",
      env: {
        ENVIRONMENT: "test",
        PERSISTENCE_BACKEND: "memory",
        JWT_SECRET: jwtSecret,
        API_PREFIX,
        // Explicite : un éventuel backend/.env local ne doit pas changer le comportement.
        AUTH_RATE_LIMIT_ENABLED: "false",
        LOG_LEVEL: "WARNING",
        PYTHONUTF8: "1",
        PYTHONPATH: ".",
      },
    },
    // Mode « textile » (npm run dev:textile) : l'interface v2 est celle de l'app Textile.
    frontend("frontend", "textile", FRONTEND_PORT, FRONTEND_URL),
    // Mode « apparel » (npm run dev:apparel) : la v2 de l'app Prêt-à-porter.
    frontend("frontend-apparel", "apparel", APPAREL_FRONTEND_PORT, APPAREL_FRONTEND_URL),
    // Mode « motos » (npm run dev:motos) : la v2 de l'app Motos.
    frontend("frontend-motos", "motos", MOTOS_FRONTEND_PORT, MOTOS_FRONTEND_URL),
  ],
});
