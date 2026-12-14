# Parcours — Déplacements de stock (Motos)

Décidé avec le client le 2026-12-14. Concerne le profil **Motos** (trois lieux : Garoua,
boutique ; Garoua-Boulaï et Ngaoundéré, entrepôts). Reprend l'idée du cahier des charges
(Lot 2), simplifiée, **sans lien avec les camions** pour l'instant.

> Statut : **codé (v2 M4, 2026-12-14), à côté de la v1.** Serveur : `/shops/{id}/transfers`
> (créer, lister, lire, recevoir, annuler ; migration 0030 ; droits gérant + comptable, annulation
> du comptable limitée à ses déplacements du jour). Écrans v2 Motos : Plus → Déplacements (gérant :
> tuile ; comptable : ligne de son Plus). Pas encore fait : la mention « En route vers … » de
> l'écran Stock (`96:6772`).
>
> Maquettes : page Figma « Écrans — Motos »
> (nœud `83:4932`), cadre **Parcours — Déplacements de stock (Motos)** `94:8338` : seule entrée
> Plus → Déplacements `94:8903`, créer `95:3878` / `95:4234` / `95:4654`,
> plus que le stock `95:5082`, créé `96:3984`, liste `96:4538`, recevoir `96:4955`, reçu en
> partie `96:5352` / `96:5697`, annuler `96:6210`, stock par lieu « En route » `96:6772`.
> Lieu de réception de l'arrivage : cadre **Parcours — Stock (Motos)** `83:5400`, écrans
> `83:5524` et `83:5635`.

## Règles

- **Qui** : le gérant et le comptable créent les déplacements et confirment les réceptions.
  Le vendeur ne voit pas cet écran.
- **En deux temps** : départ (le stock sort et passe « En route »), puis réception.
- **De partout à partout** : n'importe quel lieu vers n'importe quel autre (différent).
- **Nombre par modèle** seulement : pas de numéro de châssis dans un déplacement.
- Pas plus que le stock du lieu de départ.
- **Pas d'alerte** de déplacement en retard.
- Les motos qui n'arrivent pas **restent « En route »** (pas de perte ni d'abîmé pour l'instant).

## Accès

- Gérant : « Plus » → **Déplacements** : la liste, avec le bouton **« Nouveau déplacement »**
  (libellés explicites : jamais « Nouveau » seul).
- Comptable : entrée **« Déplacements »** de son menu.
- **Pas de bouton sur l'écran Stock** (décision client du 2026-12-14 : le Stock est déjà assez
  chargé ; les déplacements se lancent depuis « Plus »).

## 1. Créer un déplacement

- **De** : lieu de départ. **Vers** : lieu d'arrivée, différent.
- **Motos** : recherche d'un modèle + nombre (limité au stock du lieu de départ). Plusieurs
  modèles possibles.
- **Note** facultative (ex. « camion de Moussa »).
- **Valider** : le stock sort du lieu de départ, le déplacement reçoit un numéro et passe
  **« En route »** ; le lieu d'arrivée affiche « En route vers Garoua : 3 » dans le stock par
  lieu.

## 2. Liste des déplacements

- « En route » en haut, puis « Reçu en partie », puis « Reçu ».
- Une ligne : départ → arrivée, date, nombre de motos, état.

## 3. Recevoir

- Ouvrir un déplacement en route : pour chaque modèle, nombre reçu pré-rempli au nombre
  envoyé, modifiable vers le bas.
- **Confirmer** : le reçu entre dans le stock du lieu d'arrivée. Tout reçu → **« Reçu »** ;
  sinon **« Reçu en partie »** et le reste reste en route (réception suivante possible).

## 4. Annuler

- Seulement tant que rien n'est reçu ; les motos reviennent au lieu de départ.

## Arrivage (lien)

- Le lieu de réception d'un arrivage se choisit : **Garoua par défaut**, ou Garoua-Boulaï,
  ou Ngaoundéré.
