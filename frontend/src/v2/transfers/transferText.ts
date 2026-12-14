/** Textes des déplacements (docs/parcours/deplacements.md ; Figma « Parcours — Déplacements »). */

export const TRANSFERS_TITLE = "Déplacements";
export const NEW_TRANSFER = "Nouveau déplacement";
export const SEE_TRANSFERS = "Voir les déplacements";
export const LIST_LOADING = "Lecture des déplacements…";
export const LIST_OFFLINE = "Connexion nécessaire pour voir les déplacements.";
export const LIST_FAILED = "Déplacements indisponibles";
export const NO_TRANSFER = "Aucun déplacement pour l'instant.";

export const FROM_LABEL = "De (départ)";
export const TO_LABEL = "Vers (arrivée)";
export const ADD_MODEL = "Ajouter un modèle";
export const PICK_TITLE = "Ajouter un modèle";
export const PICK_SEARCH = "Marque ou modèle";
export const PICK_CLOSE = "Fermer la recherche";
export const COUNT_LABEL = "Nombre de motos";
export const REMOVE_MODEL = "Retirer ce modèle";
export const NOTE_LABEL = "Note (facultatif)";
export const NOTE_HINT = "ex. camion de Moussa";
export const TO_MOVE = "À déplacer";
export const VALIDATE_TRANSFER = "Valider le déplacement";
export const DRAFT_INCOMPLETE = "Choisissez le départ, l'arrivée et au moins un modèle.";
export const PICK_FROM_FIRST = "Choisissez d'abord le lieu de départ.";
export const STOCK_LOADING = "Lecture du stock…";
export const STOCK_OFFLINE = "Connexion nécessaire pour préparer un déplacement.";
export const STOCK_FAILED = "Stock indisponible";
export const SEND_FAILED = "Déplacement non enregistré";
export const OFFLINE_SAVE =
  "Connexion nécessaire : rien n'est enregistré. Votre saisie est conservée ; réessayez quand le réseau revient.";

export const RECEIVED_TITLE = "Motos reçues";
export const CONFIRM_RECEIPT = "Confirmer la réception";
export const RECEIVE_FAILED = "Réception non enregistrée";
export const CANCEL_TRANSFER = "Annuler le déplacement";
export const KEEP_TRANSFER = "Garder le déplacement";
export const CANCEL_FAILED = "Annulation impossible";
export const BY_MODEL = "Par modèle";
export const DETAIL_LOADING = "Lecture du déplacement…";

export const STATUS_LABELS = {
  in_transit: "En route",
  partially_received: "Reçu en partie",
  received: "Reçu",
  cancelled: "Annulé",
} as const;
