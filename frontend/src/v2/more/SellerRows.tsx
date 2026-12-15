import { RotateCcw } from "lucide-react";
import type { ShopMember } from "../../core/gateways/shopAdminContract";
import { FormMessage } from "../../features/expenses/FormMessage";
import { useAction } from "../../features/shopSettings/useAction";
import { Button, EmptyState, ListCard, ListCardRow } from "../../shared/ui";
import { useMoreDeps } from "./moreDeps";
import {
  NO_SELLER,
  REACTIVATE,
  reactivatedNotice,
  REMOVED_LABEL,
  SELLER_ACTIONS,
  SELLERS_LABEL,
} from "./settingsText";

export interface SellerRowsProps {
  active: ShopMember[];
  removed: ShopMember[];
  onOpen: (seller: ShopMember) => void;
}

/** Liste des vendeurs actifs puis, s'il y en a, la section « Accès retirés ». */
export function SellerRows({ active, removed, onOpen }: SellerRowsProps) {
  const rows = (list: ShopMember[]) =>
    list.map((seller) => (
      <ListCardRow
        key={seller.user_id}
        title={seller.name}
        subtitle={seller.phone}
        onOpen={() => {
          onOpen(seller);
        }}
      />
    ));
  return (
    <>
      {active.length === 0 ? (
        <EmptyState message={NO_SELLER} />
      ) : (
        <ListCard label={SELLERS_LABEL}>{rows(active)}</ListCard>
      )}
      {removed.length > 0 && <ListCard label={REMOVED_LABEL}>{rows(removed)}</ListCard>}
    </>
  );
}

export interface RemovedSellerActionsProps {
  shopId: string;
  seller: ShopMember;
  /** Accès rendu (PATCH `active: true`) : message à afficher, la liste se relit. */
  onChanged: (notice: string) => void;
}

/** Personne retirée touchée : « Réactiver l'accès » (sans confirmation, comme la v1). */
export function RemovedSellerActions({ shopId, seller, onChanged }: RemovedSellerActionsProps) {
  const { admin } = useMoreDeps();
  const action = useAction();
  const reactivate = async () => {
    const done = await action.run("reactivate", async () => {
      await admin.updateMember(shopId, seller.user_id, { active: true, version: seller.version });
    });
    if (done) onChanged(reactivatedNotice(seller.name));
  };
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
        icon={RotateCcw}
        loading={action.busy === "reactivate"}
        onClick={() => void reactivate()}
      >
        {REACTIVATE}
      </Button>
    </section>
  );
}
