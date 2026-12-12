# Parcours — Créances (Textile)

Décidé avec le client le 2026-12-12. Maquettes : Figma « Gestion de boutique — Textile », page
« Écrans — Textile », cadre **Parcours — Créances** (nœud `59:3293`) ; écran de référence **06 Créances** (nœud
`12:706`). Fichier : https://www.figma.com/design/2xutM8bYzuZth76XGofYq5

> Statut : **décidé, pas encore codé.**

## Principe

Créances est **un cahier de notes dans l'application**, rien de plus : on note qui doit combien et
les versements. **On retire tout le reste** : garants, pièces jointes (CNI, contrat), rappels,
passage en perte, conditions, vendeur responsable.

Un client peut avoir **plusieurs achats à crédit**. Un versement s'applique **automatiquement au
plus ancien** ; le système fait le reste, et le gérant voit à quelle commande chaque versement a été
appliqué.

## Vendeur : enregistrer un versement, c'est tout

Le vendeur **ne voit ni la liste des clients ni leur historique**. L'onglet Créances lui ouvre
directement le formulaire :

1. **Client** : saisie avec propositions pendant la frappe (clients déjà chargés). Une fois le client
   choisi, son **reste à payer** s'affiche (pour éviter de trop encaisser).
2. **Montant**, **Espèces / Mobile Money** (numéro facultatif, comme à la vente).
3. **Commande (facultatif)** : une note libre, ex. « V-000124 » ou « robe de mariage ».
4. « Reste après ce versement » calculé, puis **« Valider le versement »**.
5. **Versement enregistré** : montant reçu, nouveau reste, **Imprimer** / **Partager** le reçu,
   « Nouveau versement ».

Le vendeur peut encaisser **le crédit de n'importe quel client**, même une vente qu'il n'a pas faite.

## Gérant : la liste, la fiche, ajouter une dette

0. **Liste** : un seul chiffre « **À recevoir** » (toute la boutique) ; **« Enregistrer un
   versement »** (principal) et **« Ajouter une dette »** ; « Chercher un client » ; **une ligne par
   client** : nom, téléphone, reste, depuis quand, triées par reste décroissant. Pas de filtre.
   Un client soldé sort de la liste (on le retrouve par la recherche).
1. **Fiche d'un client** : reste total, bouton **Appeler** ; ses **achats à crédit** (date, total,
   versé, reste) ; ses **versements** (date, montant, mode, **qui l'a encaissé**, **commande à
   laquelle il a été appliqué**, note éventuelle) ; « Enregistrer un versement » (client déjà rempli).
2. **Ajouter une dette** (dette d'avant l'application, ou notée à la main) : client (propositions,
   ou « Ajouter « nom » »), téléphone facultatif, montant dû, date, note facultative.
   « Enregistrer la dette » → retour à la liste avec un message.

## Conséquences pour le code (à faire)

- Vendeur : l'écran Créances devient le formulaire de versement (pas de liste).
- Versement : imputation automatique au crédit le plus ancien du client ; note « commande » libre ;
  encaissement possible par n'importe quel vendeur, avec son nom enregistré.
- Retirer garants, pièces jointes, rappels, perte, conditions, vendeur responsable.
- « Ajouter une dette » remplace « Créance ancienne » (gérant).
