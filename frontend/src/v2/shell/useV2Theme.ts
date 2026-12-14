import { useEffect } from "react";
import { configuredAppProfile } from "../../core/app/appProfile";
import type { V2ProfileCode } from "../profile/v2Profile";

/**
 * Couleurs du profil ouvert (`data-app-profile`, tokens.css) : Textile (terre), Prêt-à-porter
 * (violet), Motos (bleu, couleurs par défaut). Un build de profil les pose déjà au démarrage (`main.tsx`) ; en mode générique (dev,
 * tests) la v2 pose celles de la boutique ouverte le temps de son affichage, puis rend la racine
 * telle qu'elle était.
 */
export function useV2Theme(code: V2ProfileCode): void {
  useEffect(() => {
    if (configuredAppProfile !== null) return;
    const root = document.documentElement;
    const before = root.dataset["appProfile"];
    root.dataset["appProfile"] = code;
    return () => {
      if (before === undefined) delete root.dataset["appProfile"];
      else root.dataset["appProfile"] = before;
    };
  }, [code]);
}
