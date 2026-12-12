import { useState } from "react";
import { Check } from "lucide-react";
import type { MemberCreated } from "../../core/gateways/shopAdminContract";
import { FormMessage } from "../../features/expenses/FormMessage";
import { useAction } from "../../features/shopSettings/useAction";
import { Button, TextField } from "../../shared/ui";
import { V2TopBar } from "../ui/V2TopBar";
import { useMoreDeps } from "./moreDeps";
import {
  ADD_SELLER,
  CREATE_SELLER,
  NAME_REQUIRED,
  PHONE_REQUIRED,
  SELLER_CODE_HINT,
  SELLER_NAME,
  SELLER_PHONE,
  SELLER_PHONE_HINT,
} from "./settingsText";

export interface AddSellerFormProps {
  shopId: string;
  onBack: () => void;
  onCreated: (created: MemberCreated) => void;
}

interface Problems {
  name?: string | undefined;
  phone?: string | undefined;
}

/**
 * Ajouter un vendeur (P8) : nom et téléphone ; le serveur crée le compte avec le rôle vendeur
 * et renvoie le code provisoire de 6 chiffres (affiché une seule fois, P8 bis). Un refus de
 * l'API devient un message ; la saisie reste.
 */
export function AddSellerForm({ shopId, onBack, onCreated }: AddSellerFormProps) {
  const { admin } = useMoreDeps();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [problems, setProblems] = useState<Problems>({});
  const action = useAction();

  const submit = async () => {
    const found: Problems = {
      ...(name.trim() === "" ? { name: NAME_REQUIRED } : {}),
      ...(phone.trim() === "" ? { phone: PHONE_REQUIRED } : {}),
    };
    setProblems(found);
    if (Object.keys(found).length > 0) return;
    await action.run("add", async () => {
      onCreated(
        await admin.addMember(shopId, { name: name.trim(), phone: phone.trim(), role: "seller" }),
      );
    });
  };

  return (
    <>
      <V2TopBar title={ADD_SELLER} onBack={onBack} />
      <form
        className="flex flex-col gap-4"
        aria-label={ADD_SELLER}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <TextField
          label={SELLER_NAME}
          value={name}
          maxLength={120}
          autoComplete="off"
          error={problems.name}
          onChange={(event) => {
            setName(event.target.value);
            setProblems((current) => ({ ...current, name: undefined }));
          }}
        />
        <TextField
          label={SELLER_PHONE}
          hint={SELLER_PHONE_HINT}
          type="tel"
          inputMode="tel"
          value={phone}
          maxLength={32}
          autoComplete="off"
          error={problems.phone}
          onChange={(event) => {
            setPhone(event.target.value);
            setProblems((current) => ({ ...current, phone: undefined }));
          }}
        />
        <p className="m-0 text-body text-text-muted">{SELLER_CODE_HINT}</p>
        {action.message !== null && <FormMessage text={action.message} />}
        <Button type="submit" size="lg" fullWidth icon={Check} loading={action.busy === "add"}>
          {CREATE_SELLER}
        </Button>
      </form>
    </>
  );
}
