import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Plugin } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import { APP_PROFILE_CODES, appProfileFromCode } from "./config/app-profile";
import { resolveColorFromFile } from "./config/tokens";
import { appVersion } from "./config/version";

/** Remplace %THEME_COLOR% dans index.html ; échoue si le marqueur a disparu. */
function appIdentityHtml(title: string, description: string, themeColor: string): Plugin {
  return {
    name: "app-identity-html",
    transformIndexHtml(html) {
      if (!html.includes("%THEME_COLOR%")) {
        throw new Error("index.html : marqueur %THEME_COLOR% introuvable");
      }
      if (!html.includes("%APP_TITLE%") || !html.includes("%APP_DESCRIPTION%")) {
        throw new Error("index.html : marqueurs d'identité introuvables");
      }
      return html
        .replaceAll("%THEME_COLOR%", themeColor)
        .replaceAll("%APP_TITLE%", title)
        .replaceAll("%APP_DESCRIPTION%", description);
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const modeProfile = APP_PROFILE_CODES.includes(mode as (typeof APP_PROFILE_CODES)[number])
    ? mode
    : undefined;
  const profile = appProfileFromCode(env["VITE_APP_PROFILE"] ?? modeProfile);
  const appName = profile?.label ?? "Gestion de boutique";
  const appShortName = profile?.shortLabel ?? "Boutique";
  // Couleurs lues dans tokens.css (résolues pour le profil) : aucune couleur recopiée ici.
  const themeColor = profile?.themeColor ?? resolveColorFromFile("--color-primary", profile?.code);
  const background = resolveColorFromFile("--color-bg", profile?.code);

  return {
    plugins: [
      react(),
      tailwindcss(),
      appIdentityHtml(
        appName,
        profile?.description ?? "Gestion de boutique : stock, ventes, crédits et dépenses.",
        themeColor,
      ),
      VitePWA({
        // Service worker écrit à la main (src/sw.ts) : précache seulement pour T03.
        strategies: "injectManifest",
        srcDir: "src",
        filename: "sw.ts",
        // « prompt » : la nouvelle version attend la fermeture des onglets ou l'appui sur
        // « Mettre à jour » (specs.md § 7.3). Jamais de rechargement forcé.
        registerType: "prompt",
        // Inscription faite par l'application (src/core/pwa/updates.ts) : elle surveille aussi
        // les nouvelles versions (à l'ouverture puis toutes les 30 min).
        injectRegister: false,
        includeAssets: ["icons/icon.svg"],
        manifest: {
          name: appName,
          short_name: appShortName,
          description: profile?.description ?? "Stock, ventes, crédits et dépenses de la boutique.",
          lang: "fr",
          dir: "ltr",
          start_url: "/",
          scope: "/",
          display: "standalone",
          orientation: "portrait",
          theme_color: themeColor,
          background_color: background,
          // Icônes PROVISOIRES générées par scripts/generate-icons.mjs (à remplacer par le logo).
          icons: [
            { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
            { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
            {
              src: "/icons/icon-512.png",
              sizes: "512x512",
              type: "image/png",
              purpose: "maskable",
            },
          ],
        },
        injectManifest: {
          globPatterns: ["**/*.{js,css,html,svg,png,webmanifest}"],
          // File hors connexion (Dexie, T23) : hors précache. Elle n'est téléchargée que si le
          // droit `offline_capture` est actif, puis gardée par le cache d'exécution (cache d'abord).
          globIgnores: ["**/assets/engine-*.js"],
        },
        devOptions: { enabled: false },
      }),
    ],
    define: {
      // Numéro de version affiché dans l'application (Réglages, Mon compte).
      __APP_VERSION__: JSON.stringify(appVersion()),
    },
    server: {
      // En développement, /api est relayé vers le backend local (même origine, D11) ; port de
      // backend/README.md. 127.0.0.1 et non localhost : uvicorn n'écoute pas en IPv6 (::1).
      proxy: { "/api": "http://127.0.0.1:8000" },
    },
    build: {
      sourcemap: false,
    },
  };
});
