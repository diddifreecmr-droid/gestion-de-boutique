/** Textes des Arrivages et fournisseurs v2 (parcours Plus, P1 à P4). */
import { count } from "../../features/dashboard/homeText";
import { formatMoney } from "../../shared/format";

/* Liste (P1, P4). */
export const SUPPLIERS_TITLE = "Arrivages et fournisseurs";
export const TO_PAY = "À payer aux fournisseurs";
export const PAY_SUPPLIER = "Payer un fournisseur";
export const SUPPLIERS_TO_PAY = "Fournisseurs à payer";
export const NO_SUPPLIER_DUE = "Aucun reste dû pour l'instant.";
export const ARRIVALS = "Arrivages";
export const ARRIVALS_META = "12 derniers mois";
export const NO_ARRIVAL = "Aucun arrivage sur les 12 derniers mois.";
export const LIST_OFFLINE = "Connexion nécessaire pour afficher les fournisseurs et les arrivages.";
export const LIST_FAILED = "Fournisseurs indisponibles";
export const NO_NUMBER = "Sans n°";
export const unpaidText = (n: number) =>
  count(n, "arrivage non soldé", "arrivages non soldés", "arrivages antérieurs non soldés");
export const fabricsText = (n: number) => count(n, "tissu", "tissus");

/* Fiche (P2). */
export const BALANCE = "Reste dû";
export const COST = "Coût";
export const PAID = "Versé";
export const REMAINING = "Reste";
export const SETTLED = "Soldé";
export const PAYMENTS = "Paiements";
export const NO_PAYMENT = "Aucun paiement pour l'instant.";
export const PAY_THIS = "Payer ce fournisseur";
export const SHEET_OFFLINE = "Connexion nécessaire pour lire le compte du fournisseur.";
export const SHEET_FAILED = "Compte du fournisseur indisponible";

/* Payer (P3, P4). */
export const PAY_TITLE = "Payer un fournisseur";
export const SUPPLIER_LABEL = "Fournisseur";
export const SUPPLIER_PLACEHOLDER = "Nom du fournisseur";
export const SUGGESTIONS_LABEL = "Fournisseurs proposés";
export const NO_SUPPLIER_FOUND = "Aucun fournisseur ne porte ce nom.";
export const AMOUNT_LABEL = "Montant";
export const MODE_LABEL = "Mode de paiement";
export const MOBILE_MONEY_REFERENCE = "Numéro Mobile Money (facultatif)";
export const NOTE_LABEL = "Notes (facultatif)";
export const NOTE_PLACEHOLDER = "ex. versé à M. Mbarga fils";
export const AFTER_LABEL = "Reste après ce paiement";
export const SUBMIT_PAYMENT = "Valider le paiement";
export const SUPPLIER_REQUIRED = "Choisissez le fournisseur dans les propositions";
export const AMOUNT_REQUIRED = "Le montant est vide";
export const PAYMENT_FAILED = "Paiement refusé";
export const MODES_OFFLINE = "Connexion nécessaire pour enregistrer un paiement.";
export const MODES_FAILED = "Modes de paiement indisponibles";
export const overpaymentMessage = (remaining: number) =>
  `Le montant dépasse ce que vous devez à ce fournisseur : reste dû ${formatMoney(remaining)}. Rien n'a été enregistré.`;
export const paidTitle = (amount: number) => `Paiement enregistré : ${formatMoney(amount)}`;
export const paidDetail = (supplier: string, mode: string, remaining: number) =>
  `${supplier} · ${mode}. Reste dû : ${formatMoney(remaining)}.`;
