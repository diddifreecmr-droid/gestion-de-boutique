/** Textes des Créances v2 (docs/parcours/creances.md, Figma « Parcours — Créances »). */
import { daysText } from "../../features/receivables/labels";
import { formatDate, formatMoney } from "../../shared/format";

export const NO_CREDIT_FOR_ROLE =
  "Les créances v2 sont réservées au gérant et au vendeur. Utilisez l'écran Créances habituel.";

/* Versement (V0 à V3). */
export const PAYMENT_TITLE = "Enregistrer un versement";
export const CUSTOMER_LABEL = "Client";
export const CUSTOMER_PLACEHOLDER = "Nom du client";
export const SUGGESTIONS_LABEL = "Clients proposés";
export const CUSTOMERS_OFFLINE = "Connexion nécessaire pour proposer les clients.";
export const NO_CUSTOMER_FOUND = "Aucun client ne porte ce nom.";
export const AMOUNT_LABEL = "Montant";
export const MODE_LABEL = "Mode de paiement";
export const MOBILE_MONEY_REFERENCE = "Numéro Mobile Money (facultatif)";
export const ORDER_LABEL = "Commande (facultatif)";
export const ORDER_PLACEHOLDER = "ex. V-000124 ou robe de mariage";
export const DUE_LABEL = "Reste à payer";
export const DUE_LOADING = "Lecture du reste à payer…";
export const DUE_UNAVAILABLE = "Reste à payer indisponible";
export const AFTER_LABEL = "Reste après ce versement";
export const SUBMIT_PAYMENT = "Valider le versement";
export const CUSTOMER_REQUIRED = "Choisissez le client dans les propositions";
export const AMOUNT_REQUIRED = "Le montant est vide";
export const PAYMENT_FAILED = "Versement refusé";
export const MODES_OFFLINE = "Connexion nécessaire pour enregistrer un versement.";
export const MODES_FAILED = "Modes de paiement indisponibles";

export const overpaymentMessage = (remaining: number) =>
  `Le montant dépasse ce que le client doit : reste à payer ${formatMoney(remaining)}. Rien n'a été enregistré.`;

export const DONE_TITLE = "Versement enregistré";
export const RECEIVED_LABEL = "Reçu";
export const ORDER_NOTE_LABEL = "Commande";
export const ALLOCATIONS_LABEL = "Appliqué aux achats";
export const NEW_PAYMENT = "Nouveau versement";
export const BACK_TO_LIST = "Retour aux créances";

/** « V-000124 · reste 2 000 FCFA » ou, dette sans vente, « reçu R-000087 · soldée ». */
export function allocationDetail(remaining: number): string {
  return remaining === 0 ? "soldé" : `reste ${formatMoney(remaining)}`;
}

/* Liste du gérant (G0, G3). */
export const LIST_TITLE = "Créances";
export const TO_RECEIVE = "À recevoir";
export const ADD_DEBT = "Ajouter une dette";
export const SEARCH_LABEL = "Chercher un client";
export const DEBTORS_LABEL = "Clients qui doivent";
export const NO_DEBTOR = "Aucun client ne doit d'argent pour l'instant.";
export const LIST_OFFLINE = "Connexion nécessaire pour afficher les créances.";
export const LIST_FAILED = "Créances indisponibles";
export const SETTLED = "Soldé";

export const clientsText = (n: number) => `${String(n)} client${n > 1 ? "s" : ""}`;
export const sinceText = (days: number) => `depuis ${daysText(days)}`;
export const lastPaymentText = (on: string) => `dernier versement le ${formatDate(on)}`;

/* Fiche d'un client (G1). */
export const CALL = "Appeler";
/** Client sans numéro (B11) : affiché à la place du téléphone, aucun bouton « Appeler ». */
export const NO_PHONE = "Sans numéro";
export const CREDITS_LABEL = "Achats à crédit";
export const PAYMENTS_LABEL = "Versements";
export const NO_CREDIT = "Aucun achat à crédit en cours.";
export const NO_PAYMENT = "Aucun versement pour l'instant.";
export const SHEET_OFFLINE = "Connexion nécessaire pour lire le compte du client.";
export const SHEET_FAILED = "Compte du client indisponible";
export const collectedBy = (name: string) => `encaissé par ${name}`;

/* Ajouter une dette (G2, G3). */
export const DEBT_TITLE = "Ajouter une dette";
export const PHONE_LABEL = "Téléphone (facultatif)";
export const DEBT_AMOUNT = "Montant dû";
export const DEBT_DATE = "Date";
export const DEBT_NOTE = "Note (facultatif)";
export const SUBMIT_DEBT = "Enregistrer la dette";
export const DEBT_FAILED = "Dette refusée";
export const debtDoneTitle = (name: string) => `Dette enregistrée : ${name}`;
export const debtDoneDetail = (amount: number, on: string) =>
  `${formatMoney(amount)}, depuis le ${formatDate(on)}.`;

/* Coupure réseau : la saisie reste, on réessaie. */
export const PAYMENT_OFFLINE =
  "Connexion nécessaire : le versement n'est pas enregistré. Votre saisie est conservée ; appuyez de nouveau sur « Valider le versement » quand le réseau revient.";
export const DEBT_OFFLINE =
  "Connexion nécessaire : la dette n'est pas enregistrée. Votre saisie est conservée ; appuyez de nouveau sur « Enregistrer la dette » quand le réseau revient.";
