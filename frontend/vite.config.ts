import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Plugin } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import {
  APP_PROFILE_CODES,
  appProfileFromCode,
  brandAsset,
  type AppProfileDefinition,
} from "./config/app-profile";
import { resolveColorFromFile } from "./config/tokens";
import { appVersion } from "./config/version";

/** Icônes de l'application : logo de la marque pour un build de profil, icônes génériques sinon. */
function appIcons(profile: AppProfileDefinition | null) {
  if (profile === null) {
    return {
      favicon: "/icons/icon.svg",
      faviconType: "image/svg+xml",
      apple: "/icons/icon-192.png",
      icon192: "/icons/icon-192.png",
      icon512: "/icons/icon-512.png",
      maskable: "/icons/icon-512.png",
    };
  }
  return {
    favicon: brandAsset(profile.code, "icon-192.png"),
    faviconType: "image/png",
    apple: brandAsset(profile.code, "apple-touch-icon.png"),
    icon192: brandAsset(profile.code, "icon-192.png"),
    icon512: brandAsset(profile.code, "icon-512.png"),
    maskable: brandAsset(profile.code, "maskable-512.png"),
  };
}

/** Remplace %THEME_COLOR% dans index.html ; échoue si le marqueur a disparu. */
function appIdentityHtml(
  title: string,
  description: string,
  themeColor: string,
  icons: ReturnType<typeof appIcons>,
): Plugin {
  return {
    name: "app-identity-html",
    transformIndexHtml(html) {
      if (!html.includes("%THEME_COLOR%")) {
        throw new Error("index.html : marqueur %THEME_COLOR% introuvable");
      }
      if (!html.includes("%APP_TITLE%") || !html.includes("%APP_DESCRIPTION%")) {
        throw new Error("index.html : marqueurs d'identité introuvables");
      }
      if (!html.includes("%APP_ICON%") || !html.includes("%APPLE_ICON%")) {
        throw new Error("index.html : marqueurs d'icône introuvables");
      }
      return html
        .replaceAll("%APP_ICON_TYPE%", icons.faviconType)
        .replaceAll("%APP_ICON%", icons.favicon)
        .replaceAll("%APPLE_ICON%", icons.apple)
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
  const icons = appIcons(profile);
  // Précache : seulement les fichiers de marque de cette application (pas ceux des deux autres).
  const otherBrands = APP_PROFILE_CODES.filter((code) => code !== profile?.code).map(
    (code) => `brand/${code}/**`,
  );

  return {
    plugins: [
      react(),
      tailwindcss(),
      appIdentityHtml(
        appName,
        profile?.description ?? "Gestion de boutique : stock, ventes, crédits et dépenses.",
        themeColor,
        icons,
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
          // Build de profil : logo de la marque (scripts/brand-assets.py) ; sinon icônes génériques.
          icons: [
            { src: icons.icon192, sizes: "192x192", type: "image/png" },
            { src: icons.icon512, sizes: "512x512", type: "image/png" },
            {
              src: icons.maskable,
              sizes: "512x512",
              type: "image/png",
              purpose: "maskable",
            },
          ],
        },
        injectManifest: {
          globPatterns: ["**/*.{js,css,html,svg,png,webp,webmanifest}"],
          // File hors connexion (Dexie, T23) : hors précache. Elle n'est téléchargée que si le
          // droit `offline_capture` est actif, puis gardée par le cache d'exécution (cache d'abord).
          globIgnores: ["**/assets/engine-*.js", ...otherBrands],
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
