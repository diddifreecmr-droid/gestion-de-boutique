import { useMemo } from "react";
import { useActiveShop } from "../../app/shopContext";
import { useServices } from "../../core/services/servicesContext";
import { EmptyState } from "../../shared/ui";
import { createCreditDeps, CreditContext } from "./creditDeps";
import { NO_CREDIT_FOR_ROLE } from "./creditText";
import { OwnerCredit } from "./OwnerCredit";
import { SellerCredit } from "./SellerCredit";

/**
 * Créances v2 (docs/parcours/creances.md) : un cahier de notes. Vendeur : le formulaire de
 * versement, rien d'autre ; gérant : la liste, la fiche d'un client, « Ajouter une dette ».
 * Un autre rôle (comptable, chauffeur) : phrase claire, jamais une page blanche.
 */
export function V2CreditPage() {
  const { shopId, role } = useActiveShop();
  const services = useServices();
  const deps = useMemo(() => createCreditDeps(services), [services]);
  if (role !== "owner" && role !== "seller") {
    return (
      <>
        <h1 className="m-0 text-title font-bold text-text">Créances</h1>
        <EmptyState message={NO_CREDIT_FOR_ROLE} />
      </>
    );
  }
  return (
    <CreditContext.Provider value={deps}>
      {role === "owner" ? <OwnerCredit shopId={shopId} /> : <SellerCredit shopId={shopId} />}
    </CreditContext.Provider>
  );
}
