import { useState } from "react";
import { KeyRound, UserMinus } from "lucide-react";
import type { ShopMember } from "../../core/gateways/shopAdminContract";
import { FormMessage } from "../../features/expenses/FormMessage";
import { useAction } from "../../features/shopSettings/useAction";
import { Button, ConfirmDialog } from "../../shared/ui";
import { useMoreDeps } from "./moreDeps";
import {
  NEW_CODE,
  NEW_CODE_BODY,
  newCodeTitle,
  REMOVE,
  removeBody,
  removeTitle,
  SELLER_ACTIONS,
} from "./settingsText";

export interface SellerActionsProps {
  shopId: string;
  seller: ShopMember;
  /** Code provisoire renvoyé une seule fois par `reset-pin`. */
  onReset: (seller: ShopMember, pin: string) => void;
  /** Vendeur retiré (`active: false`) : la liste se relit. */
  onRemoved: (seller: ShopMember) => void;
}

type Ask = "reset" | "remove" | null;

/**
 * Vendeur touché (P7) : « Nouveau code » (reset-pin, après confirmation : son code actuel ne
 * marchera plus) et « Retirer » (PATCH `active: false`, après confirmation).
 */
export function SellerActions({ shopId, seller, onReset, onRemoved }: SellerActionsProps) {
  const { admin } = useMoreDeps();
  const action = useAction();
  const [ask, setAsk] = useState<Ask>(null);
  const reset = () =>
    action.run("reset", async () => {
      onReset(seller, await admin.resetPin(shopId, seller.user_id));
    });
  const remove = () =>
    action.run("remove", async () => {
      await admin.updateMember(shopId, seller.user_id, { active: false, version: seller.version });
      onRemoved(seller);
    });
  return (
    <section
      aria-label={`${SELLER_ACTIONS} ${seller.name}`}
      className="flex flex-col gap-3 rounded-lg bg-surface p-4 shadow-card"
    >
      <p className="m-0 flex flex-col">
        <span className="text-lead font-semibold text-text">{seller.name}</span>
        <span className="text-body text-text-muted">{seller.phone}</span>
      </p>
      {action.message !== null && <FormMessage text={action.message} />}
      <Button
        variant="secondary"
        fullWidth
        icon={KeyRound}
        loading={action.busy === "reset"}
        onClick={() => {
          setAsk("reset");
        }}
      >
        {NEW_CODE}
      </Button>
      <Button
        variant="danger"
        fullWidth
        icon={UserMinus}
        loading={action.busy === "remove"}
        onClick={() => {
          setAsk("remove");
        }}
      >
        {REMOVE}
      </Button>
      <ConfirmDialog
        open={ask === "reset"}
        title={newCodeTitle(seller.name)}
        confirmLabel={NEW_CODE}
        confirmIcon={KeyRound}
        onCancel={() => {
          setAsk(null);
        }}
        onConfirm={() => {
          setAsk(null);
          void reset();
        }}
      >
        {NEW_CODE_BODY}
      </ConfirmDialog>
      <ConfirmDialog
        open={ask === "remove"}
        title={removeTitle(seller.name)}
        confirmLabel={REMOVE}
        confirmIcon={UserMinus}
        onCancel={() => {
          setAsk(null);
        }}
        onConfirm={() => {
          setAsk(null);
          void remove();
        }}
      >
        {removeBody(seller.name)}
      </ConfirmDialog>
    </section>
  );
}
