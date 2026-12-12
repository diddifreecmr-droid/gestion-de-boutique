import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** Chemin unique des tokens (design-system.md § 9.1). */
export const TOKENS_CSS = fileURLToPath(new URL("../src/shared/ui/tokens.css", import.meta.url));

/**
 * Lit la valeur d'un token dans le CSS donné. Utilisé par la configuration de build
 * (manifest, theme-color, icônes) pour ne jamais recopier une couleur hors de tokens.css.
 * Échoue si le token est absent ou défini deux fois.
 */
export function readToken(css: string, name: string): string {
  if (!/^--[a-z0-9-]+$/.test(name)) {
    throw new Error(`Nom de token invalide : « ${name} »`);
  }
  const pattern = new RegExp(`^\\s*${name}\\s*:\\s*([^;]+);`, "gm");
  const matches = [...css.matchAll(pattern)];
  const [first] = matches;
  if (first === undefined || matches.length !== 1) {
    throw new Error(
      `Token ${name} : ${String(matches.length)} définition(s) trouvée(s), 1 attendue`,
    );
  }
  const value = first[1]?.trim();
  if (value === undefined || value === "") {
    throw new Error(`Token ${name} vide`);
  }
  return value;
}

export function readTokenFromFile(name: string, file: string = TOKENS_CSS): string {
  return readToken(readFileSync(file, "utf8"), name);
}

const HEX = /^#[0-9a-f]{6}$/i;
const PROFILE_VAR = /^var\((--app-profile-[a-z0-9-]+),\s*(#[0-9a-f]{6})\)$/i;

/** Contenu du bloc `:root[data-app-profile="…"] { … }`, ou `null` si le profil n'en a pas. */
function profileBlock(css: string, profile: string): string | null {
  if (!/^[a-z]+$/.test(profile)) throw new Error(`Profil invalide : « ${profile} »`);
  const pattern = new RegExp(`:root\\[data-app-profile="${profile}"\\]\\s*\\{([^}]*)\\}`, "g");
  const blocks = [...css.matchAll(pattern)];
  if (blocks.length > 1) throw new Error(`Profil ${profile} : ${String(blocks.length)} blocs`);
  return blocks[0]?.[1] ?? null;
}

/**
 * Couleur hexadécimale d'un token pour le build (manifest, theme-color) : valeur directe, ou
 * `var(--app-profile-x, #défaut)` résolue avec le bloc du profil (design-system § 9.3).
 * Échoue sur toute autre forme : jamais un `var(…)` brut dans le manifest.
 */
export function resolveColor(css: string, name: string, profile?: string): string {
  const raw = readToken(css, name);
  if (HEX.test(raw)) return raw;
  const parts = PROFILE_VAR.exec(raw);
  const variable = parts?.[1];
  const fallback = parts?.[2];
  if (variable === undefined || fallback === undefined) {
    throw new Error(`Token ${name} : couleur non résolue « ${raw} »`);
  }
  const block = profile === undefined ? null : profileBlock(css, profile);
  if (block === null || !new RegExp(`^\\s*${variable}\\s*:`, "m").test(block)) return fallback;
  const value = readToken(block, variable);
  if (!HEX.test(value)) throw new Error(`Token ${variable} (${String(profile)}) : « ${value} »`);
  return value;
}

export function resolveColorFromFile(name: string, profile?: string): string {
  return resolveColor(readFileSync(TOKENS_CSS, "utf8"), name, profile);
}
