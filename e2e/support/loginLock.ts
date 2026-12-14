/**
 * Verrou entre workers autour de la connexion d'un **même compte**.
 *
 * Deux connexions simultanées du même compte se gênent côté backend (`VERSION_CONFLICT`,
 * défaut documenté par tests/v2/login-concurrency.spec.ts). Les parcours v2 ne testent pas ce
 * cas : ils se connectent donc l'un après l'autre (un dossier par compte, `mkdir` atomique).
 * Délai dépassé : erreur explicite (fail-fast), jamais d'attente sans fin.
 */
import { mkdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { BACKEND_PORT } from "./env";

const WAIT_MS = 20_000;
const STALE_MS = 30_000;

function isExists(error: unknown): boolean {
  return (error as NodeJS.ErrnoException).code === "EEXIST";
}

export async function withAccountLock<T>(phone: string, action: () => Promise<T>): Promise<T> {
  const dir = join(tmpdir(), `gestion-boutique-e2e-login-${String(BACKEND_PORT)}-${phone}`);
  const deadline = Date.now() + WAIT_MS;
  for (;;) {
    try {
      mkdirSync(dir);
      break;
    } catch (error) {
      if (!isExists(error)) throw error;
      // Verrou laissé par un worker interrompu : repris après STALE_MS.
      if (Date.now() - statSync(dir).mtimeMs > STALE_MS) rmSync(dir, { recursive: true, force: true });
      if (Date.now() > deadline) throw new Error(`Connexion de ${phone} : verrou non obtenu en ${String(WAIT_MS)} ms`);
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }
  try {
    return await action();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
