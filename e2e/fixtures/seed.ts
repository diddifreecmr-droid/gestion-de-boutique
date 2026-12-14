/**
 * Données amorcées des tests E2E.
 *
 * Persistance mémoire : les données vivent dans le processus uvicorn. `servers/seeded_backend.py`
 * (lancé par `playwright.config.ts`) crée l'administrateur plateforme et joue le jeu de
 * démonstration du backend (`app.bootstrap.seed_demo` : « Démo Motos », « Démo Prêt-à-porter »,
 * « Démo Tissus ») **dans** ce processus, puis écrit les comptes de « Démo Tissus » (codes
 * aléatoires du lancement) dans `SEED_FILE` (dossier temporaire, jamais dans git).
 *
 * `textileShop` : la boutique Textile amorcée (interface v2).
 * `shopA` / `shopB` : jeu de recette Lot 1 (JDD-0, boutique « Motos Garoua » + témoin) — toujours
 * non fourni ; ces fixtures échouent explicitement (parcours v1 en `test.fixme(SEED_BLOCKED)`).
 */
import { readFileSync } from "node:fs";
import { test as base } from "@playwright/test";
import { SEED_FILE } from "../support/env";

export const SEED_BLOCKED =
  "amorçage : JDD-0 de la recette Lot 1 (boutique A « Motos Garoua », B témoin) non fourni — seule « Démo Tissus » est amorcée";

/** Identifiants d'une boutique amorcée. */
export interface SeededShop {
  shopId: string;
  ownerName: string;
  ownerPhone: string;
  ownerPin: string;
  sellerName: string;
  sellerPhone: string;
  sellerPin: string;
}

const KEYS: readonly (keyof SeededShop)[] = [
  "shopId",
  "ownerName",
  "ownerPhone",
  "ownerPin",
  "sellerName",
  "sellerPhone",
  "sellerPin",
];

/** Lit et valide le fichier d'amorçage (fail-fast : absent, illisible ou incomplet). */
export function readTextileShop(): SeededShop {
  const raw: unknown = JSON.parse(readFileSync(SEED_FILE, "utf-8"));
  const textile = (raw as { textile?: Record<string, unknown> } | null)?.textile;
  if (textile === undefined || textile === null) {
    throw new Error(`${SEED_FILE} : clé « textile » absente`);
  }
  for (const key of KEYS) {
    if (typeof textile[key] !== "string" || textile[key] === "") {
      throw new Error(`${SEED_FILE} : « textile.${key} » absent ou vide`);
    }
  }
  return textile as unknown as SeededShop;
}

export const test = base.extend<{
  textileShop: SeededShop;
  shopA: SeededShop;
  shopB: SeededShop;
}>({
  textileShop: async ({}, use) => {
    await use(readTextileShop());
  },
  shopA: async ({}, use) => {
    void use;
    throw new Error(`Fixture shopA indisponible (${SEED_BLOCKED})`);
  },
  shopB: async ({}, use) => {
    void use;
    throw new Error(`Fixture shopB indisponible (${SEED_BLOCKED})`);
  },
});

export { expect } from "@playwright/test";
