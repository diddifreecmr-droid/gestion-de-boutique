/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Préfixe de l'API (même origine, proxy `/api` : specs.md D11). */
  readonly VITE_API_BASE: string;
  /** Profil fixé par le build spécialisé (`motos`, `apparel` ou `textile`). */
  readonly VITE_APP_PROFILE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/** Version de l'application, injectée au build (vite.config.ts → config/version.ts). */
declare const __APP_VERSION__: string;
