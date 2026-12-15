import type { ReactNode } from "react";
import { brandAsset, type AppProfileDefinition } from "../../../config/app-profile";
import { configuredAppProfile } from "../../core/app/appProfile";

/** Logo de la marque de l'application, en tête des écrans de connexion (build de profil seul). */
export function BrandLogo({ profile }: { profile: AppProfileDefinition | null }) {
  if (profile === null) return null;
  return (
    <img
      src={brandAsset(profile.code, "logo.webp")}
      alt={profile.brandName}
      className="mx-auto h-40 w-auto max-w-full object-contain"
      decoding="async"
    />
  );
}

/** Mise en page des écrans d'authentification : une colonne de 600 px au plus (§ 4.2). */
export function AuthScreen({
  title,
  intro,
  children,
  profile = configuredAppProfile,
}: {
  title: string;
  intro?: string;
  children: ReactNode;
  /** Profil de l'application (logo) ; par défaut celui du build. */
  profile?: AppProfileDefinition | null;
}) {
  return (
    <main className="mx-auto flex w-full max-w-150 flex-col gap-5 p-4">
      <BrandLogo profile={profile} />
      <header className="flex flex-col gap-2">
        <p className="m-0 text-label font-semibold text-primary">Gestion de boutique</p>
        <h1 className="m-0 text-title font-bold text-text">{title}</h1>
        {intro !== undefined && <p className="m-0 text-body text-text-muted">{intro}</p>}
      </header>
      {children}
    </main>
  );
}
