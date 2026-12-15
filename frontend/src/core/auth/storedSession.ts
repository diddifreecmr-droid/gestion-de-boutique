/**
 * Session gardée sur l'appareil pour la reprise hors ligne (specs § 7.2) : le jeton d'accès et
 * le profil de l'utilisateur, sous une seule clé. Le stockage peut être indisponible (mode
 * privé, quota) : écrire ou effacer n'empêche alors jamais une connexion, la session continue
 * en mémoire, simplement sans reprise hors ligne.
 */
import type { TokenResponse } from "../api/types";
import type { parseMe } from "./me";

type Me = ReturnType<typeof parseMe>;

export interface AccessToken {
  value: string;
  expiresAt: number;
}

export interface CachedSession {
  token: AccessToken;
  me: Me;
}

const STORED_SESSION = "boutique-session-v1";

interface StoredSession {
  token?: AccessToken;
  me?: Me | null;
}

function read(): StoredSession | null {
  const raw = localStorage.getItem(STORED_SESSION);
  return raw === null ? null : (JSON.parse(raw) as StoredSession);
}

/** Écriture tolérante : voir l'en-tête du module. */
function write(session: StoredSession): void {
  try {
    localStorage.setItem(STORED_SESSION, JSON.stringify(session));
  } catch {
    // Stockage indisponible : la session reste en mémoire, sans reprise hors ligne.
  }
}

/** Jeton d'une connexion ou d'un rafraîchissement, gardé ; illisible : erreur (fail-fast). */
export function acceptToken(response: TokenResponse): AccessToken {
  const expiresAt = Date.parse(response.expires_at);
  if (response.access_token === "" || Number.isNaN(expiresAt)) {
    throw new Error("Réponse de session invalide : jeton ou expiration illisible");
  }
  const token = { value: response.access_token, expiresAt };
  storeToken(token);
  return token;
}

/** Nouveau jeton ; le profil déjà gardé est conservé (il est relu juste après). */
export function storeToken(token: AccessToken): void {
  let me: Me | null = null;
  try {
    me = read()?.me ?? null;
  } catch {
    // Valeur illisible : elle est remplacée par le jeton seul.
  }
  write({ token, me });
}

export function storeSession(token: AccessToken, me: Me): void {
  write({ token, me });
}

export function clearStoredSession(): void {
  try {
    localStorage.removeItem(STORED_SESSION);
  } catch {
    // Stockage indisponible : rien n'y a été gardé.
  }
}

/**
 * Session gardée, utilisable hors ligne : jeton encore valide **et** profil présent (un jeton
 * gardé sans profil, `me: null`, ne suffit pas). `null` sinon, ou si la valeur est illisible.
 */
export function readCachedSession(now: number): CachedSession | null {
  let stored: StoredSession | null;
  try {
    stored = read();
  } catch {
    return null;
  }
  const token = stored?.token;
  const me = stored?.me;
  if (token === undefined || me === undefined || me === null) return null;
  if (typeof token.value !== "string" || token.expiresAt <= now) return null;
  return { token, me };
}
