# Parcours — Plus (Textile)

Décidé avec le client le 2026-12-12. Maquettes : Figma « Gestion de boutique — Textile », page
« Écrans — Textile », cadre **Parcours — Plus** (nœud `68:4515`) ; écran de référence **08 Plus** (nœud `13:761`).
Fichier : https://www.figma.com/design/2xutM8bYzuZth76XGofYq5

> Statut : **décidé, pas encore codé.**

## Ce que contient Plus

**Gérant** : Tableau de bord · **Arrivages et fournisseurs** · Dépenses · Réglages.

**Vendeur** : Mon compte · Se déconnecter.

**Masqués de l'interface (le code reste, rien n'est supprimé)** : Clients, Journal, et **Import**
(Excel) — l'import sera nécessaire plus tard, pas maintenant.

## Arrivages et fournisseurs (gérant)

1. **Liste** : « À payer aux fournisseurs » (total), bouton **« Payer un fournisseur »**, les
   fournisseurs qui ont un reste dû, puis les arrivages (bon, date, fournisseur, coût total).
2. **Fiche d'un fournisseur** : reste dû, ses arrivages (coût, versé, reste), ses paiements.
3. **Payer un fournisseur** : fournisseur (propositions), reste dû affiché, **montant**,
   **Espèces / Mobile Money**, **notes (facultatif)** ; « Reste après ce paiement » calculé.
4. **Paiement enregistré** : retour à la liste avec un message ; le reste dû se met à jour.

Un paiement s'applique au plus ancien arrivage non soldé du fournisseur (comme pour les clients).

## Dépenses (gérant)

La liste des dépenses notées (montant, date, notes), total de la période, « Ajouter une dépense »
(même formulaire que depuis le tableau de bord).

## Réglages (gérant)

- **Boutique** : nom et logo.
- **Vendeurs** : liste ; **« Ajouter un vendeur »** — le gérant crée lui-même le compte : **nom,
  téléphone, code secret provisoire de 6 chiffres** (comme aujourd'hui : le vendeur le change à sa
  première connexion) ; donner un nouveau code ; retirer un vendeur.
- **Mon compte** : nom, téléphone, changer son code secret, se déconnecter.

## Écrans non redessinés (Connexion, etc.)

Décision du 2026-12-12 : tout écran qui n'a pas été redessiné avec le client **garde le
fonctionnement déjà codé** ; on adapte seulement les couleurs et le style Textile. La Connexion
reste telle quelle (téléphone + code secret de 6 chiffres).
