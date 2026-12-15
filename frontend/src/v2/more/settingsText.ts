/** Textes des Réglages v2 (parcours Plus, P6 à P9) : boutique, vendeurs, ajout d'un vendeur. */

/* Boutique (P9). */
export const SHOP_TITLE = "Boutique";
export const SHOP_NAME = "Nom de la boutique";
export const SHOP_NAME_HINT = "Affiché en haut de l'application et sur les reçus.";
export const RENAME_SHOP = "Modifier le nom de la boutique";
export const SAVE_NAME = "Enregistrer le nom";
export const shopRenamed = (name: string) => `La boutique s'appelle maintenant ${name}.`;
export const SHOP_OFFLINE = "Connexion nécessaire pour lire les réglages de la boutique.";
export const SHOP_FAILED = "Réglages indisponibles";

/* Vendeurs (P7). */
export const SELLERS_TITLE = "Vendeurs";
export const ADD_SELLER = "Ajouter un vendeur";
export const SELLERS_LABEL = "Vendeurs de la boutique";
export const NO_SELLER = "Aucun vendeur pour l'instant.";
export const SELLERS_OFFLINE = "Connexion nécessaire pour afficher les vendeurs.";
export const SELLERS_FAILED = "Vendeurs indisponibles";
export const NEW_CODE = "Nouveau code";
export const REMOVE = "Retirer";
export const newCodeTitle = (name: string) => `Nouveau code pour ${name} ?`;
export const NEW_CODE_BODY =
  "Son code actuel ne marchera plus. Un code provisoire s'affichera une seule fois ; il le changera à sa prochaine connexion.";
export const removeTitle = (name: string) => `Retirer ${name} ?`;
export const removeBody = (name: string) =>
  `${name} n'aura plus accès à cette boutique. Ses ventes restent dans l'historique.`;
export const removedNotice = (name: string) => `${name} n'a plus accès à la boutique.`;
export const SELLER_ACTIONS = "Actions sur le vendeur";
export const RENAME = "Modifier le nom";
export const renameTitle = (name: string) => `Modifier le nom de ${name}`;
export const renamedNotice = (name: string) => `Nom enregistré : ${name}.`;
export const CHANGE_ROLE = "Changer le rôle";
export const roleTitle = (name: string) => `Changer le rôle de ${name}`;
export const SAVE_ROLE = "Enregistrer le rôle";
export const roleNotice = (name: string, role: string) => `${name} est maintenant : ${role}.`;
export const CHANGE_PLACE = "Changer le lieu habituel";
export const placeTitle = (name: string) => `Lieu habituel de ${name}`;
export const SAVE_PLACE = "Enregistrer le lieu";
export const placeNotice = (name: string, place: string) => `${name} vend maintenant à ${place}.`;
export const REMOVED_LABEL = "Accès retirés";
export const REACTIVATE = "Réactiver l'accès";
export const reactivatedNotice = (name: string) => `${name} a de nouveau accès à la boutique.`;

/* Ajouter un vendeur (P8, P8 bis). */
export const SELLER_NAME = "Nom";
export const SELLER_PHONE = "Numéro de téléphone";
export const SELLER_PHONE_HINT = "Il se connecte avec ce numéro.";
export const SELLER_PLACE = "Lieu de vente habituel";
export const PLACE_REQUIRED = "Choisissez son lieu de vente habituel";
export const SELLER_CODE_HINT =
  "Un code secret provisoire de 6 chiffres lui sera donné ; il le change à sa première connexion.";
export const CREATE_SELLER = "Créer le compte";
export const NAME_REQUIRED = "Le nom est vide";
export const PHONE_REQUIRED = "Le téléphone est vide";
export const createdTitle = (name: string) => `Compte créé : ${name}`;
export const createdDetail = (phone: string) =>
  `Il se connecte avec ${phone} et le code provisoire ci-dessous, puis choisit le sien.`;
export const attachedTitle = (name: string) => `Compte rattaché : ${name}`;
export const attachedDetail = (phone: string) =>
  `Ce numéro (${phone}) avait déjà un compte : il garde son nom et son code secret.`;
export const resetTitle = (name: string) => `Nouveau code pour ${name}`;
export const resetDetail = (phone: string) =>
  `Son ancien code ne marche plus. Il se connecte avec ${phone} et ce code provisoire, puis choisit le sien.`;
export const TEMPORARY_CODE = "Code provisoire";
export const CODE_NOTED = "J'ai noté le code";
export const CODE_ONCE = "Ce code ne sera plus affiché.";
