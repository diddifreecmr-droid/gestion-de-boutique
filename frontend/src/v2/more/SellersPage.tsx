import { useState } from "react";
import { UserPlus } from "lucide-react";
import { useNavigate } from "react-router";
import { useActiveShop } from "../../app/shopContext";
import type { MemberCreated, ShopMember } from "../../core/gateways/shopAdminContract";
import { Button, EmptyState, ListCard, ListCardRow } from "../../shared/ui";
import { HomePending } from "../home/HomePending";
import { useHomeLoad } from "../home/useHomeLoad";
import { V2_SEGMENTS, v2Path } from "../shell/v2Paths";
import { NoticeBanner, type Notice } from "../ui/NoticeBanner";
import { V2TopBar } from "../ui/V2TopBar";
import { AddSellerForm } from "./AddSellerForm";
import { useMoreDeps } from "./moreDeps";
import { SellerActions } from "./SellerActions";
import {
  ADD_SELLER,
  attachedDetail,
  attachedTitle,
  createdDetail,
  createdTitle,
  NO_SELLER,
  removedNotice,
  resetDetail,
  resetTitle,
  SELLERS_FAILED,
  SELLERS_LABEL,
  SELLERS_OFFLINE,
  SELLERS_TITLE,
} from "./settingsText";
import { TemporaryCode } from "./TemporaryCode";

type View = { kind: "list" } | { kind: "add" };
/** Code provisoire à montrer une seule fois (création ou nouveau code). */
interface Shown {
  title: string;
  detail: string;
  pin: string;
}

/** Les vendeurs actifs de la boutique (`GET /members`, filtré par rôle). */
function sellersOf(members: ShopMember[]): ShopMember[] {
  return members.filter((member) => member.role === "seller" && member.active);
}

/**
 * Vendeurs (P7, P8, P8 bis) : la liste, « Ajouter un vendeur », et — vendeur touché —
 * « Nouveau code » ou « Retirer ». Le code provisoire est affiché une seule fois.
 */
export function SellersPage() {
  const { shopId } = useActiveShop();
  const navigate = useNavigate();
  const { admin } = useMoreDeps();
  const members = useHomeLoad(`v2-sellers:${shopId}`, () => admin.members(shopId));
  const [view, setView] = useState<View>({ kind: "list" });
  const [selected, setSelected] = useState<ShopMember | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [shown, setShown] = useState<Shown | null>(null);

  const toList = () => {
    setView({ kind: "list" });
    setSelected(null);
    members.retry();
  };
  const onCreated = (created: MemberCreated) => {
    const { name, phone } = created.member;
    setShown(
      created.temporary_pin === null
        ? null
        : { title: createdTitle(name), detail: createdDetail(phone), pin: created.temporary_pin },
    );
    setNotice(
      created.temporary_pin === null
        ? { title: attachedTitle(name), detail: attachedDetail(phone) }
        : null,
    );
    toList();
  };

  if (view.kind === "add") {
    return <AddSellerForm shopId={shopId} onBack={toList} onCreated={onCreated} />;
  }
  return (
    <>
      <V2TopBar
        title={SELLERS_TITLE}
        onBack={() => void navigate(v2Path(shopId, V2_SEGMENTS.moreSettings))}
      />
      {notice !== null && <NoticeBanner notice={notice} />}
      {shown !== null && (
        <TemporaryCode
          {...shown}
          onDone={() => {
            setShown(null);
          }}
        />
      )}
      <Button
        size="lg"
        fullWidth
        icon={UserPlus}
        onClick={() => {
          setNotice(null);
          setShown(null);
          setView({ kind: "add" });
        }}
      >
        {ADD_SELLER}
      </Button>
      {members.load.status !== "ready" ? (
        <HomePending
          load={members.load}
          retry={members.retry}
          label="Lecture des vendeurs…"
          offlineMessage={SELLERS_OFFLINE}
          failedMessage={SELLERS_FAILED}
        />
      ) : (
        <Rows
          sellers={sellersOf(members.load.value)}
          onOpen={(seller) => {
            setNotice(null);
            setSelected((current) => (current?.user_id === seller.user_id ? null : seller));
          }}
        />
      )}
      {selected !== null && (
        <SellerActions
          shopId={shopId}
          seller={selected}
          onReset={(seller, pin) => {
            setShown({ title: resetTitle(seller.name), detail: resetDetail(seller.phone), pin });
            setSelected(null);
          }}
          onRemoved={(seller) => {
            setNotice({ title: removedNotice(seller.name), detail: "" });
            toList();
          }}
        />
      )}
    </>
  );
}

function Rows({
  sellers,
  onOpen,
}: {
  sellers: ShopMember[];
  onOpen: (seller: ShopMember) => void;
}) {
  if (sellers.length === 0) return <EmptyState message={NO_SELLER} />;
  return (
    <ListCard label={SELLERS_LABEL}>
      {sellers.map((seller) => (
        <ListCardRow
          key={seller.user_id}
          title={seller.name}
          subtitle={seller.phone}
          onOpen={() => {
            onOpen(seller);
          }}
        />
      ))}
    </ListCard>
  );
}
