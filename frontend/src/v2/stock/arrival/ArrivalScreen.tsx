import { useState } from "react";
import { PackageOpen, Plus } from "lucide-react";
import type { SaleLocation } from "../../../core/gateways/catalogContract";
import type {
  Purchase,
  PurchasingGateway,
  Supplier,
} from "../../../core/gateways/purchasingContract";
import { FormAlert } from "../../../features/auth/FormAlert";
import { Button, EmptyState } from "../../../shared/ui";
import { SaleTopBar } from "../../sale/SaleTopBar";
import { arrivalIssues } from "./arrivalChecks";
import { arrivalCosting } from "./arrivalCosting";
import { ArrivalCosts } from "./ArrivalCosts";
import { ArrivalDialogs } from "./ArrivalDialogs";
import { arrivalArticleOfCreated, type ArrivalArticle } from "./arrivalDraft";
import { ArrivalLineRows } from "./ArrivalLineRows";
import { ArrivalSearch } from "./ArrivalSearch";
import { ARRIVAL_TITLE } from "./arrivalText";
import { useArrivalVocab } from "./arrivalVocab";
import { ArrivalTotalBar } from "./ArrivalTotalBar";
import { NewFabricPanel } from "./NewFabricPanel";
import { SupplierBlock } from "./SupplierBlock";
import { useArrivalLines } from "./useArrivalLines";
import { useArrivalSubmit } from "./useArrivalSubmit";

export interface ArrivalScreenProps {
  shopId: string;
  gateway: PurchasingGateway;
  suppliers: readonly Supplier[];
  cashModeId: string;
  location: SaleLocation;
  today: string;
  onRecorded: (purchase: Purchase) => void;
  /** Sortie par ‹ : retour à la liste du stock (après confirmation si des tissus sont saisis). */
  onExit: () => void;
}

/**
 * Écran unique du Nouvel arrivage (docs/parcours/stock.md, étapes 1 à 4) : en-tête fournisseur,
 * « Ajouter un tissu » (même fenêtre que la vente, dernière ligne « Nouveau tissu ? »), carte du
 * tissu reçu ouverte **en haut**, une seule à la fois ; coûts, paiement du fournisseur et total
 * sur le même écran. La saisie n'est jamais effacée par un échec.
 */
export function ArrivalScreen(props: ArrivalScreenProps) {
  const { shopId, gateway, cashModeId, location, today, onRecorded, onExit } = props;
  const vocab = useArrivalVocab();
  const lines = useArrivalLines(today);
  const { draft, patch, open } = lines;
  const [suppliers, setSuppliers] = useState<readonly Supplier[]>(props.suppliers);
  const [searching, setSearching] = useState(false);
  const [creating, setCreating] = useState<string | null>(null);
  const [headerOpen, setHeaderOpen] = useState(true);
  const [leaving, setLeaving] = useState(false);
  const submit = useArrivalSubmit({
    shopId,
    gateway,
    cashModeId,
    today,
    draft,
    setDraft: lines.setDraft,
    onRecorded,
  });
  const costing = arrivalCosting(draft.lines, draft.costAmount ?? 0);
  const issues = submit.showErrors ? arrivalIssues(draft, today, vocab) : {};
  const headerIssue = issues.supplier !== undefined || issues.date !== undefined;
  const add = (article: ArrivalArticle) => {
    lines.add(article);
    setSearching(false);
    setCreating(null);
    setHeaderOpen(false);
  };

  if (creating !== null) {
    return (
      <NewFabricPanel
        shopId={shopId}
        fabric={creating}
        onCreated={(article) => {
          add(arrivalArticleOfCreated(article, vocab.measure));
        }}
        onBack={() => {
          setCreating(null);
          setSearching(true);
        }}
      />
    );
  }

  const addButton = (
    <Button
      variant="secondary"
      fullWidth
      icon={Plus}
      onClick={() => {
        setSearching(true);
      }}
      {...(open === undefined ? {} : { disabledReason: vocab.validateFirst })}
    >
      {vocab.addItem}
    </Button>
  );

  return (
    <>
      <SaleTopBar
        title={ARRIVAL_TITLE}
        onBack={() => {
          if (draft.lines.length === 0) onExit();
          else setLeaving(true);
        }}
      />
      <SupplierBlock
        shopId={shopId}
        gateway={gateway}
        suppliers={suppliers}
        value={draft.supplier}
        onChange={(supplier) => {
          patch({ supplier });
        }}
        onCreated={(created) => {
          setSuppliers((current) => [...current, created]);
        }}
        invoiceRef={draft.invoiceRef}
        onInvoiceRef={(invoiceRef) => {
          patch({ invoiceRef });
        }}
        date={draft.date}
        onDate={(date) => {
          patch({ date });
        }}
        errors={{ supplier: issues.supplier, date: issues.date }}
        collapsed={!headerOpen && !headerIssue}
        onExpand={() => {
          setHeaderOpen(true);
        }}
      />
      {draft.lines.length === 0 ? (
        <EmptyState icon={PackageOpen} message={vocab.noItemYet} action={addButton} />
      ) : (
        <>
          {addButton}
          <ArrivalLineRows
            lines={draft.lines}
            openKey={draft.openKey}
            locationName={location.name}
            costing={costing}
            showErrors={lines.lineErrors || submit.showErrors}
            onChange={lines.changeLine}
            onOpen={lines.openLine}
            onValidate={() => {
              lines.settleOpen();
            }}
            onRemove={lines.removeLine}
          />
          <ArrivalCosts
            draft={draft}
            costing={costing}
            errors={{ costAmount: issues.costAmount, deposit: issues.deposit }}
            onChange={patch}
          />
        </>
      )}
      <FormAlert message={submit.message} />
      <ArrivalTotalBar
        costing={costing}
        submitting={submit.submitting}
        onSubmit={() => void submit.submit()}
      />
      {searching && (
        <ArrivalSearch
          shopId={shopId}
          location={location}
          lines={draft.lines}
          onPick={add}
          onCreate={(fabric) => {
            setSearching(false);
            setCreating(fabric);
          }}
          onClose={() => {
            setSearching(false);
          }}
        />
      )}
      <ArrivalDialogs
        lines={draft.lines}
        leaving={leaving}
        onAbandon={onExit}
        onStay={() => {
          setLeaving(false);
        }}
        gaps={submit.gaps}
        onConfirmGaps={() => void submit.confirmGaps()}
        onFixGaps={submit.dismissGaps}
      />
    </>
  );
}
