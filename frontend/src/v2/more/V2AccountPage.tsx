import { KeyRound, LogOut } from "lucide-react";
import { useNavigate } from "react-router";
import { useActiveShop } from "../../app/shopContext";
import { useSignedIn } from "../../core/services/servicesContext";
import { CHANGE_PIN_PATH } from "../../features/auth/ChangePinPage";
import { Button } from "../../shared/ui";
import { V2_SEGMENTS, v2Path } from "../shell/v2Paths";
import { V2TopBar } from "../ui/V2TopBar";
import { ACCOUNT, CHANGE_PIN, NAME_LABEL, PHONE_LABEL, ROLE_LABEL, SIGN_OUT } from "./moreText";
import { useSignOut } from "./SignOutDialogs";

function Line({ label, value }: { label: string; value: string }) {
  return (
    <p className="m-0 flex items-baseline justify-between gap-4">
      <span className="text-body text-text-muted">{label}</span>
      <strong className="text-body font-semibold text-text">{value}</strong>
    </p>
  );
}

/**
 * Mon compte (P10), gérant comme vendeur : nom, téléphone, rôle ; « Changer mon code secret »
 * ouvre l'écran de changement de code existant ; « Se déconnecter » passe par la session.
 */
export function V2AccountPage() {
  const me = useSignedIn();
  const { shopId, role, profile } = useActiveShop();
  const navigate = useNavigate();
  const signOut = useSignOut();
  return (
    <>
      <V2TopBar title={ACCOUNT} onBack={() => void navigate(v2Path(shopId, V2_SEGMENTS.more))} />
      <section
        aria-label={ACCOUNT}
        className="flex flex-col gap-2 rounded-lg bg-surface p-4 shadow-card"
      >
        <Line label={NAME_LABEL} value={me.name} />
        <Line label={PHONE_LABEL} value={me.phone} />
        <Line label={ROLE_LABEL} value={profile.roleLabel(role)} />
      </section>
      <Button
        variant="secondary"
        fullWidth
        icon={KeyRound}
        onClick={() => void navigate(CHANGE_PIN_PATH)}
      >
        {CHANGE_PIN}
      </Button>
      <Button variant="danger" fullWidth icon={LogOut} onClick={signOut.start}>
        {SIGN_OUT}
      </Button>
      {signOut.dialogs}
    </>
  );
}
