import { useEffect } from "react";
import { configuredAppProfile } from "../../core/app/appProfile";

/**
 * Couleurs Textile (`data-app-profile="textile"`, tokens.css). Le build textile les pose déjà au
 * démarrage (`main.tsx`) ; en mode générique (dev, tests) la v2 les pose le temps de son
 * affichage, puis rend la racine telle qu'elle était.
 */
export function useTextileTheme(): void {
  useEffect(() => {
    if (configuredAppProfile !== null) return;
    const root = document.documentElement;
    const before = root.dataset["appProfile"];
    root.dataset["appProfile"] = "textile";
    return () => {
      if (before === undefined) delete root.dataset["appProfile"];
      else root.dataset["appProfile"] = before;
    };
  }, []);
}
