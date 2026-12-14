import { useState } from "react";
import { Plus, ShoppingBag } from "lucide-react";
import type { SaleLocation } from "../../core/gateways/catalogContract";
import type { SaleResult } from "../../core/gateways/salesContract";
import { FormAlert } from "../../features/auth/FormAlert";
import { Button, ConfirmDialog, EmptyState } from "../../shared/ui";
import { useV2Profile } from "../profile/v2ProfileContext";
import { ArticleSearchDialog } from "./ArticleSearchDialog";
import { newVehicleLine, takenByArticle } from "./vehicleLine";
import { CreditDeposit } from "./CreditDeposit";
import { LineRows } from "./LineRows";
import { PaymentChoiceChips } from "./PaymentChoice";
import { SaleCustomerField } from "./SaleCustomer";
import type { SaleModes } from "./saleCommand";
import { saleIssues } from "./saleChecks";
import {
  lineComplete,
  newV2Draft,
  newV2Line,
  saleTotal,
  type V2Line,
  type V2SaleDraft,
} from "./saleDraft";
import { abandonText } from "./saleText";
import { SaleTopBar } from "./SaleTopBar";
import { SaleTotalBar } from "./SaleTotalBar";
import { useV2Submit } from "./useV2Submit";

export const ADD_ARTICLE = "Ajouter un article";
export const VALIDATE_FIRST = "Validez d'abord l'article en cours.";
export const NO_ARTICLE_YET = "Aucun article pour l'instant";
export const ABANDON_TITLE = "Abandonner cette vente ?";

export interface SaleScreenProps {
  shopId: string;
  location: SaleLocation;
  modes: SaleModes;
  onRecorded: (sale: SaleResult) => void;
  /** Sortie par ‹ : retour à l'Accueil (après confirmation si la vente a des articles). */
  onExit: () => void;
}

/**
 * Écran unique de la vente (docs/parcours/nouvelle-vente.md) : la fenêtre de recherche s'ouvre
 * d'office ; l'article choisi s'ouvre en carte **en haut**, au-dessus des lignes validées ; une
 * seule carte ouverte, « Ajouter un article » grisé tant qu'elle l'est ; paiement et total sur
 * le même écran : client (facultatif, sauf au crédit) juste au-dessus du paiement.
 */
export function SaleScreen({ shopId, location, modes, onRecorded, onExit }: SaleScreenProps) {
  const profile = useV2Profile();
  const [draft, setDraft] = useState<V2SaleDraft>(newV2Draft);
  const [searching, setSearching] = useState(true);
  const [lineErrors, setLineErrors] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const submit = useV2Submit({ shopId, location, modes, draft, setDraft, onRecorded });
  const patch = (changes: Partial<V2SaleDraft>) => {
    setDraft((current) => ({ ...current, ...changes }));
  };
  const open = draft.lines.find((line) => line.key === draft.openKey);
  const total = saleTotal(draft.lines);
  const issues = submit.showErrors ? saleIssues(draft) : {};
  const back = () => {
    if (draft.lines.length === 0) onExit();
    else setLeaving(true);
  };

  /** La carte ouverte se replie si elle est complète ; sinon ses manques s'affichent. */
  const settleOpen = (): boolean => {
    if (open === undefined) return true;
    if (!lineComplete(open)) {
      setLineErrors(true);
      return false;
    }
    patch({ openKey: null });
    return true;
  };
  const pick = (article: Parameters<typeof newV2Line>[0]) => {
    const line = profile.vehicleLine
      ? newVehicleLine(article)
      : newV2Line(article, profile.saleMode);
    setLineErrors(false);
    patch({ lines: [line, ...draft.lines], openKey: line.key });
    setSearching(false);
  };
  const changeLine = (next: V2Line) => {
    patch({ lines: draft.lines.map((line) => (line.key === next.key ? next : line)) });
  };
  const openLine = (key: string) => {
    if (!settleOpen()) return;
    setLineErrors(false);
    patch({ openKey: key });
  };
  const removeLine = (key: string) => {
    patch({ lines: draft.lines.filter((line) => line.key !== key), openKey: null });
  };
  const addButton = (
    <Button
      variant="secondary"
      fullWidth
      icon={Plus}
      onClick={() => {
        setSearching(true);
      }}
      {...(open === undefined ? {} : { disabledReason: VALIDATE_FIRST })}
    >
      {ADD_ARTICLE}
    </Button>
  );

  return (
    <>
      <SaleTopBar onBack={back} />
      {draft.lines.length === 0 ? (
        <EmptyState icon={ShoppingBag} message={NO_ARTICLE_YET} action={addButton} />
      ) : (
        <>
          {addButton}
          <LineRows
            lines={draft.lines}
            openKey={draft.openKey}
            locationName={location.name}
            showErrors={lineErrors || submit.showErrors}
            onChange={changeLine}
            onOpen={openLine}
            onValidate={() => {
              settleOpen();
            }}
            onRemove={removeLine}
          />
          <SaleCustomerField
            shopId={shopId}
            value={draft.customer}
            required={draft.payment === "credit"}
            error={issues.customerName}
            onChange={(customer) => {
              patch({ customer });
            }}
          />
          <PaymentChoiceChips
            modes={modes}
            value={draft.payment}
            phone={draft.customer.phone}
            existingCustomer={draft.customer.existing !== null}
            phoneError={issues.customerPhone}
            onChange={(payment) => {
              patch({ payment });
            }}
            onPhone={(phone) => {
              patch({ customer: { ...draft.customer, phone } });
            }}
          />
          {draft.payment === "credit" && (
            <CreditDeposit
              deposit={draft.deposit}
              total={total}
              error={issues.deposit}
              onDeposit={(deposit) => {
                patch({ deposit });
              }}
            />
          )}
        </>
      )}
      <FormAlert message={submit.message} />
      <SaleTotalBar
        total={total}
        lineCount={draft.lines.length}
        payment={draft.payment}
        submitting={submit.submitting}
        onSubmit={() => void submit.submit()}
      />
      {searching && (
        <ArticleSearchDialog
          shopId={shopId}
          locationId={location.id}
          locationName={location.name}
          excluded={profile.vehicleLine ? [] : draft.lines.map((line) => line.article.id)}
          {...(profile.vehicleLine ? { taken: takenByArticle(draft.lines) } : {})}
          onPick={pick}
          onClose={() => {
            setSearching(false);
          }}
        />
      )}
      <ConfirmDialog
        open={leaving}
        title={ABANDON_TITLE}
        confirmLabel="Abandonner"
        cancelLabel="Continuer la vente"
        onConfirm={onExit}
        onCancel={() => {
          setLeaving(false);
        }}
      >
        {abandonText(draft.lines.length)}
      </ConfirmDialog>
    </>
  );
}
