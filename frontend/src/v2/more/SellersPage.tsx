import { useState } from "react";
import { UserPlus } from "lucide-react";
import { useNavigate } from "react-router";
import { useActiveShop } from "../../app/shopContext";
import type { MemberCreated, ShopMember } from "../../core/gateways/shopAdminContract";
import { useSignedIn } from "../../core/services/servicesContext";
import { loadMemberRefs } from "../../features/shopSettings/members/memberRefs";
import { Button } from "../../shared/ui";
import { HomePending } from "../home/HomePending";
import { useHomeLoad } from "../home/useHomeLoad";
import { V2_SEGMENTS, v2Path } from "../shell/v2Paths";
import { NoticeBanner, type Notice } from "../ui/NoticeBanner";
import { V2TopBar } from "../ui/V2TopBar";
import { salePoints } from "../../features/shopSettings/members/memberRefs";
import { AddSellerForm } from "./AddSellerForm";
import { useMoreDeps } from "./moreDeps";
import { SellerActions } from "./SellerActions";
import { splitSellers } from "./sellerLists";
import { RemovedSellerActions, SellerRows } from "./SellerRows";
import {
  ADD_SELLER,
  attachedDetail,
  attachedTitle,
  createdDetail,
  createdTitle,
  removedNotice,
  resetDetail,
  resetTitle,
  SELLERS_FAILED,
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

/**
 * Vendeurs (P7, P8, P8 bis) : la liste (`GET /members`, rôles du profil et lieux comme la v1),
 * « Ajouter un vendeur », et — vendeur touché — nom, rôle, lieu habituel, « Nouveau code » ou
 * « Retirer » ; une personne retirée (« Accès retirés ») peut retrouver l'accès. Son propre
 * accès se gère depuis « Mon compte » : on n'y figure pas. Le code provisoire s'affiche une
 * seule fois.
 */
export function SellersPage() {
  const { shopId } = useActiveShop();
  const me = useSignedIn();
  const navigate = useNavigate();
  const { admin } = useMoreDeps();
  const members = useHomeLoad(`v2-sellers:${shopId}`, () => loadMemberRefs(admin, shopId));
  const [view, setView] = useState<View>({ kind: "list" });
  const [selected, setSelected] = useState<ShopMember | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [shown, setShown] = useState<Shown | null>(null);

  const toList = () => {
    setView({ kind: "list" });
    setSelected(null);
    members.retry();
  };
  const onChanged = (title: string) => {
    setNotice({ title, detail: "" });
    toList();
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
    const points = members.load.status === "ready" ? salePoints(members.load.value) : [];
    return <AddSellerForm shopId={shopId} onBack={toList} onCreated={onCreated} points={points} />;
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
        // Le lieu de vente habituel du futur vendeur vient de la liste : attendre qu'elle soit lue.
        {...(members.load.status === "ready" ? {} : { disabledReason: "Lecture des vendeurs…" })}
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
        <>
          <SellerRows
            {...splitSellers(members.load.value.members, me.userId)}
            onOpen={(seller) => {
              setNotice(null);
              setSelected((current) => (current?.user_id === seller.user_id ? null : seller));
            }}
          />
          {selected !== null && !selected.active && (
            <RemovedSellerActions shopId={shopId} seller={selected} onChanged={onChanged} />
          )}
          {selected?.active === true && (
            <SellerActions
              shopId={shopId}
              seller={selected}
              refs={members.load.value}
              onReset={(seller, pin) => {
                const detail = resetDetail(seller.phone);
                setShown({ title: resetTitle(seller.name), detail, pin });
                setSelected(null);
              }}
              onRemoved={(seller) => {
                onChanged(removedNotice(seller.name));
              }}
              onChanged={onChanged}
            />
          )}
        </>
      )}
    </>
  );
}
