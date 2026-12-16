import type { EntitlementState, ShopAccess } from "../../core/gateways/platformContract";
import { Badge, ChoiceChips } from "../../shared/ui";

type Choice = "plan" | "on" | "off";

const CHOICES = [
  { value: "plan", label: "Selon l'offre" },
  { value: "on", label: "Activé" },
  { value: "off", label: "Désactivé" },
] as const;

const ENTITLEMENT_LABELS: Readonly<Record<string, string>> = {
  offline_capture: "Saisie hors connexion",
};

function choiceOf(state: EntitlementState): Choice {
  if (state.override === null) return "plan";
  return state.override ? "on" : "off";
}

/** Valeur envoyée au serveur : `null` retire la surcharge (l'offre du compte décide). */
function overrideOf(choice: Choice): boolean | null {
  if (choice === "plan") return null;
  return choice === "on";
}

/**
 * Droits d'offre (TR-26) : valeur en vigueur et réglage de l'administrateur.
 *
 * Décision du client du 2026-12-16 : toutes les applications en version complète, sans paiement
 * ni abonnement. Ce bloc est **caché** (gardé, plus affiché par la console, ShopAdmin.tsx) :
 * le remonter dans la fiche suffit pour le montrer de nouveau.
 */
export function PlanRights({
  access,
  busy,
  onOverride,
}: {
  access: ShopAccess;
  busy: boolean;
  onOverride: (code: EntitlementState["code"], value: boolean | null) => void;
}) {
  return (
    <>
      <h2 className="m-0 text-title-sm font-bold text-text">Droits d'offre</h2>
      {access.entitlements.map((state) => {
        const label = ENTITLEMENT_LABELS[state.code] ?? state.code;
        return (
          <div key={state.code} className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-lead text-text">{label}</span>
              {state.enabled ? (
                <Badge status="success">Actif</Badge>
              ) : (
                <Badge status="offline">Inactif</Badge>
              )}
            </div>
            <ChoiceChips
              label={`Réglage : ${label}`}
              options={CHOICES}
              value={choiceOf(state)}
              onChange={(choice) => {
                if (!busy) onOverride(state.code, overrideOf(choice));
              }}
            />
          </div>
        );
      })}
    </>
  );
}
