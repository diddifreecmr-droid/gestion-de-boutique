import { LogOut } from "lucide-react";
import { Link, useLocation } from "react-router";
import { useSessionState } from "../../core/services/servicesContext";
import { Banner } from "../../shared/ui";
import { AuthScreen } from "./AuthScreen";
import { LoginForm } from "./LoginForm";

export const LOGIN_PATH = "/connexion";
export const ADMIN_LOGIN_PATH = "/connexion/admin";

/** Motif de la dernière fin de session (révocation, compte désactivé, expiration). */
function SessionNotice() {
  const state = useSessionState();
  if (state.status !== "signedOut" || state.notice === null) return null;
  return <Banner title={state.notice} icon={LogOut} />;
}

/** UC-SOC-02 — Se connecter : numéro de téléphone + code secret à 6 chiffres. */
export function LoginPage() {
  const from = (useLocation().state as { from?: string } | null)?.from;
  const toV2 = from !== undefined && (from === "/v2" || from.startsWith("/v2/"));
  return (
    <AuthScreen
      title={toV2 ? "Connexion — nouvelle interface" : "Connexion"}
      intro={
        toV2
          ? "Entrez votre numéro de téléphone et votre code secret : vous arriverez sur la nouvelle interface."
          : "Entrez votre numéro de téléphone et votre code secret."
      }
    >
      <SessionNotice />
      <LoginForm kind="pin" />
      <Link
        className="inline-flex min-h-(--control-md) items-center text-label font-semibold text-primary underline"
        to={ADMIN_LOGIN_PATH}
      >
        Connexion administrateur plateforme
      </Link>
    </AuthScreen>
  );
}

/** Administrateur plateforme : téléphone + mot de passe (10 caractères au moins). */
export function AdminLoginPage() {
  return (
    <AuthScreen
      title="Connexion administrateur"
      intro="Réservé à l'équipe qui fournit l'application : téléphone et mot de passe."
    >
      <SessionNotice />
      <LoginForm kind="password" />
      <Link
        className="inline-flex min-h-(--control-md) items-center text-label font-semibold text-primary underline"
        to={LOGIN_PATH}
      >
        Retour à la connexion des boutiques
      </Link>
    </AuthScreen>
  );
}
