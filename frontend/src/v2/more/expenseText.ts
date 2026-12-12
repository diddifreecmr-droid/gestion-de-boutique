/** Textes des Dépenses v2 (parcours Plus, P5). */
import { count } from "../../features/dashboard/homeText";

export const EXPENSES_TITLE = "Dépenses";
export const THIS_MONTH = "Ce mois";
export const PREVIOUS_MONTH = "Mois précédent";
export const NEXT_MONTH = "Mois suivant";
export const NEXT_MONTH_BLOCKED = "Le mois en cours est le plus récent";
export const PERIOD_LABEL = "Période";
export const ADD_EXPENSE = "Ajouter une dépense";
export const EXPENSES_LABEL = "Dépenses de la période";
export const NO_EXPENSE = "Aucune dépense sur cette période.";
export const LIST_OFFLINE = "Connexion nécessaire pour afficher les dépenses.";
export const LIST_FAILED = "Dépenses indisponibles";
export const NO_NOTE = "Sans note";
export const expensesText = (n: number) => count(n, "dépense", "dépenses", "Aucune dépense");

/* Formulaire. */
export const AMOUNT_LABEL = "Montant";
export const DATE_LABEL = "Date";
export const NOTE_LABEL = "Notes (facultatif)";
export const NOTE_PLACEHOLDER = "ex. loyer de décembre";
export const SUBMIT_EXPENSE = "Enregistrer la dépense";
export const AMOUNT_REQUIRED = "Le montant est vide";
export const DATE_REQUIRED = "La date est vide";
export const DATE_FUTURE = "Une date dans le futur est refusée";
export const EXPENSE_FAILED = "Dépense refusée";
export const recordedTitle = (amount: string) => `Dépense enregistrée : ${amount}`;
export const recordedDetail = (date: string, note: string | null) =>
  note === null ? `Le ${date}.` : `Le ${date} · ${note}.`;
