# Parcours — Tableau de bord (Textile)

Décidé avec le client le 2026-12-12. Maquettes : Figma « Gestion de boutique — Textile », page
« Écrans — Textile », cadre **Parcours — Tableau de bord** (nœud `63:3846`) ; écran de référence **07 Tableau de bord**
(nœud `13:684`). Fichier : https://www.figma.com/design/2xutM8bYzuZth76XGofYq5

> Statut : **décidé, pas encore codé.**

## Principes

- **Réservé au gérant.** Le vendeur a ses chiffres dans Ventes.
- On **s'arrête à la marge** (calculée article par article, coûts d'arrivage compris). Pas de
  « résultat ».
- On peut **noter les dépenses** de la boutique (loyer, électricité…) : elles s'affichent, sans
  calcul de résultat.
- **Téléphone : simple.** Pas de comparaison avec la période précédente, pas de tissus les plus
  vendus (l'historique suffit). Les **ventes par vendeur** sont dans un écran caché (détail de
  « Vendu »).
- **Ordinateur** : on ajoute la **comparaison** avec la période précédente, les **ventes par
  vendeur** et les **tissus les plus vendus**.

## Téléphone

**0. Tableau de bord** : période (Aujourd'hui par défaut) ; **Vendu**, **Encaissé**, **Marge** ;
barres des ventes des 7 derniers jours ; **À regarder** (ventes annulées par les vendeurs, tissus en
rupture ou à surveiller, à recevoir des clients, à payer aux fournisseurs), chaque ligne ouvre
l'écran concerné ; **Dépenses** de la période et « Ajouter une dépense ».

**1. Période** : fenêtre avec Aujourd'hui, Hier, 7 jours, Ce mois, ou Du … au … .

**2. Détail de « Vendu »** : les ventes de la période.
- **2 bis. Par vendeur** (l'écran caché) : un choix « Par vente | Par vendeur » en haut du détail ;
  par vendeur : nombre de ventes et montant de chacun.

**3. Détail de « Marge »** : tissu par tissu, vendu, coût, marge.

**4. Ventes annulées** : les ventes marquées « Annulée » par les vendeurs (qui, quand, montant).
Ce qu'on en fait ensuite reste à décider (voir docs/parcours/ventes.md).

**5. Ajouter une dépense** : montant, date, notes (facultatif). Retour au tableau de bord avec un
message ; le total des dépenses de la période se met à jour.

## Ordinateur

Même contenu, en largeur, plus : la **comparaison** de chaque chiffre avec la période précédente,
**ventes par vendeur** et **tissus les plus vendus** affichés directement.
