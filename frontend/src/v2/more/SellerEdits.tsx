import { useState } from "react";
import { Check } from "lucide-react";
import { parseRole } from "../../core/auth/me";
import type { MemberPatch, ShopMember } from "../../core/gateways/shopAdminContract";
import { FormMessage } from "../../features/expenses/FormMessage";
import { RenameDialog } from "../../features/settings/RenameDialog";
import {
  roleLabel,
  salePoints,
  type MemberRefs,
} from "../../features/shopSettings/members/memberRefs";
import { RoleFields } from "../../features/shopSettings/members/RoleFields";
import { roleDraftError, type RoleDraft } from "../../features/shopSettings/members/roleDraft";
import { useAction } from "../../features/shopSettings/useAction";
import { ChoiceChips, FormDialog } from "../../shared/ui";
import { useMoreDeps } from "./moreDeps";
import {
  placeNotice,
  placeTitle,
  renamedNotice,
  renameTitle,
  roleNotice,
  roleTitle,
  SAVE_NAME,
  SAVE_PLACE,
  SAVE_ROLE,
  SELLER_NAME,
} from "./settingsText";

export type SellerEdit = "name" | "role" | "place";

export interface SellerEditDialogProps {
  edit: SellerEdit;
  shopId: string;
  seller: ShopMember;
  refs: MemberRefs;
  /** Enregistré : message à afficher, la liste se relit. */
  onDone: (notice: string) => void;
  onCancel: () => void;
}

/**
 * Fenêtres d'un vendeur (P7, 15/12/2026) : « Modifier le nom », « Changer le rôle » (rôles du
 * profil, lieu habituel pour un vendeur, comme la v1) et « Changer le lieu habituel ». Le nom
 * est celui du compte : il change dans toutes ses boutiques.
 */
export function SellerEditDialog({ edit, ...props }: SellerEditDialogProps) {
  const { admin } = useMoreDeps();
  const { shopId, seller, onDone, onCancel } = props;
  const patch = async (change: Omit<MemberPatch, "version">) => {
    await admin.updateMember(shopId, seller.user_id, { ...change, version: seller.version });
  };
  if (edit === "name") {
    return (
      <RenameDialog
        title={renameTitle(seller.name)}
        label={SELLER_NAME}
        submitLabel={SAVE_NAME}
        initial={seller.name}
        save={(name) => patch({ name })}
        onDone={(name) => {
          onDone(renamedNotice(name));
        }}
        onCancel={onCancel}
      />
    );
  }
  if (edit === "role") return <RoleDialog {...props} patch={patch} />;
  return <PlaceDialog {...props} patch={patch} />;
}

interface EditProps extends Omit<SellerEditDialogProps, "edit"> {
  patch: (change: Omit<MemberPatch, "version">) => Promise<void>;
}

function RoleDialog({ seller, refs, patch, onDone, onCancel }: EditProps) {
  const action = useAction();
  const [draft, setDraft] = useState<RoleDraft>({
    role: parseRole(seller.role),
    locationId: seller.default_location_id,
  });
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    const problem = roleDraftError(refs, draft);
    setError(problem);
    if (problem !== null) return;
    const done = await action.run("role", () =>
      patch({
        role: draft.role,
        default_location_id: draft.role === "seller" ? draft.locationId : null,
      }),
    );
    if (done) onDone(roleNotice(seller.name, roleLabel(refs, draft.role)));
  };
  return (
    <FormDialog
      title={roleTitle(seller.name)}
      submitLabel={SAVE_ROLE}
      submitIcon={Check}
      busy={action.busy !== null}
      onSubmit={() => void save()}
      onCancel={onCancel}
    >
      <RoleFields
        prefix={roleTitle(seller.name)}
        refs={refs}
        draft={draft}
        error={error}
        onChange={(next) => {
          setDraft(next);
          setError(null);
        }}
      />
      {action.message !== null && <FormMessage text={action.message} />}
    </FormDialog>
  );
}

function PlaceDialog({ seller, refs, patch, onDone, onCancel }: EditProps) {
  const action = useAction();
  const points = salePoints(refs);
  const current = points.some((point) => point.id === seller.default_location_id)
    ? seller.default_location_id
    : null;
  const [chosen, setChosen] = useState<string | null>(current);
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    const place = points.find((point) => point.id === chosen);
    if (place === undefined) {
      setError("Choisissez le lieu de vente habituel");
      return;
    }
    const done = await action.run("place", () => patch({ default_location_id: place.id }));
    if (done) onDone(placeNotice(seller.name, place.name));
  };
  return (
    <FormDialog
      title={placeTitle(seller.name)}
      submitLabel={SAVE_PLACE}
      submitIcon={Check}
      busy={action.busy !== null}
      onSubmit={() => void save()}
      onCancel={onCancel}
    >
      <ChoiceChips
        label={placeTitle(seller.name)}
        options={points.map((point) => ({ value: point.id, label: point.name }))}
        value={chosen}
        onChange={(id) => {
          setChosen(id);
          setError(null);
        }}
      />
      {error !== null && <FormMessage text={error} />}
      {action.message !== null && <FormMessage text={action.message} />}
    </FormDialog>
  );
}
