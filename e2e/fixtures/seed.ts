/**
 * Données amorcées des tests E2E.
 *
 * Persistance mémoire : les données vivent dans le processus uvicorn. `servers/seeded_backend.py`
 * (lancé par `playwright.config.ts`) crée l'administrateur plateforme et joue le jeu de
 * démonstration du backend (`app.bootstrap.seed_demo` : « Démo Motos », « Démo Prêt-à-porter »,
 * « Démo Tissus ») **dans** ce processus, puis écrit les comptes de « Démo Tissus » (codes
 * aléatoires du lancement), ceux de « Démo Prêt-à-porter » et de « Démo Motos » dans
 * `SEED_FILE` (dossier temporaire, jamais dans git).
 *
 * `textileShop` : la boutique Textile amorcée (interface v2) ; `apparelShop` : la boutique
 * Prêt-à-porter amorcée (interface v2 de l'app Prêt-à-porter, projet `v2-apparel`) ;
 * `motosShop` : « Démo Motos » (interface v2 de l'app Motos, projet `v2-motos`).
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

/** Boutiques amorcées écrites dans le fichier : « Démo Tissus », « Démo Prêt-à-porter », « Démo Motos ». */
export type SeededShopKey = "textile" | "apparel" | "motos";

/** Lit et valide une boutique du fichier d'amorçage (fail-fast : absent, illisible, incomplet). */
export function readSeededShop(key: SeededShopKey): SeededShop {
  const raw: unknown = JSON.parse(readFileSync(SEED_FILE, "utf-8"));
  const shop = (raw as Partial<Record<SeededShopKey, Record<string, unknown>>> | null)?.[key];
  if (shop === undefined || shop === null) {
    throw new Error(`${SEED_FILE} : clé « ${key} » absente`);
  }
  for (const field of KEYS) {
    if (typeof shop[field] !== "string" || shop[field] === "") {
      throw new Error(`${SEED_FILE} : « ${key}.${field} » absent ou vide`);
    }
  }
  return shop as unknown as SeededShop;
}

export const readTextileShop = (): SeededShop => readSeededShop("textile");

export const test = base.extend<{
  textileShop: SeededShop;
  apparelShop: SeededShop;
  motosShop: SeededShop;
  shopA: SeededShop;
  shopB: SeededShop;
}>({
  textileShop: async ({}, use) => {
    await use(readTextileShop());
  },
  apparelShop: async ({}, use) => {
    await use(readSeededShop("apparel"));
  },
  motosShop: async ({}, use) => {
    await use(readSeededShop("motos"));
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
