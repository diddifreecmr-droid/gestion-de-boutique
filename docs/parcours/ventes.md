# Parcours — Ventes (Textile)

Décidé avec le client le 2026-12-12. Maquette de référence : Figma « Gestion de boutique — Textile »,
page « Écrans — Textile », écran **03 Ventes** (nœud `11:344`). Fichier :
https://www.figma.com/design/2xutM8bYzuZth76XGofYq5

> Statut : **décidé, pas encore codé.** Écran volontairement simple : on le modifie peu.

## Principes

- Ventes est **une simple liste, par jour**. Les ventes restent numérotées, mais le numéro sert peu :
  pas de parcours élaboré autour.
- On garde les deux chiffres du haut, **Vendu** et **Encaissé** :
  - le **vendeur** voit les chiffres de **ses** ventes ;
  - le **gérant** voit les chiffres **de toute la boutique**.

## Annuler une vente

- **Le vendeur peut annuler une vente** (pas seulement le gérant).
- L'annulation **ne retire rien** : la vente reste dans la liste, **marquée « Annulée »**, et le
  gérant la voit.
- **Ce qu'on en fait ensuite** (stock, argent, contrôle par le gérant) : **à décider plus tard.**

## Conséquences pour le code (à faire)

- Ouvrir « Annuler la vente » au vendeur (aujourd'hui réservé au gérant, motif obligatoire).
- Vérifier que Vendu / Encaissé sont limités aux ventes du vendeur quand c'est un vendeur.
