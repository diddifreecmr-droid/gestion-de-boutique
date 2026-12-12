# Plan d'exécution — Interface Textile v2

Spécification : `docs/specs/textile-v2-spec.md`. Branche : `feat/textile-ui`. Une tâche = un
commit (WIP si besoin), tests verts avant de passer à la suivante. Serveur : ajouts seulement,
suite complète `uv run pytest` verte à chaque tâche.

## Serveur (@backend)

| # | Tâche | Exigences | État |
|---|---|---|---|
| B1 | Famille de mode de paiement (`family`), mode « Mobile Money » Textile, filtre `payment_family` | T2 | fait (5d7e5a5) |
| B2 | `line_total` exact sur les lignes de vente | T3 | fait (55f847c) |
| B3 | Signalement d'annulation (`cancel-flag`), exclu de Vendu / Encaissé / marge, bloc tableau de bord | T6, T15 | fait (2050caa) |
| B4 | Arrivage : `line_total` (prix du lot) et `payments[]` à la création | T8 | fait (e0baaef) |
| B5 | Solde fournisseur + paiement fournisseur réparti | T18 | fait (a6955d3) |
| B6 | Versement client réparti + `order_note` | T11, T12 | fait (256741d) |
| B7 | Aperçu d'inventaire ancien → nouveau | T9 | fait (f0011d9) |
| B8 | Dépense sans catégorie (« Divers ») | T16 | fait (42ff076) |
| B9 | Tableau de bord : par vendeur, tissus les plus vendus | T15 | à faire |
| B10 | Stock lisible par le vendeur en profil Textile (quantités sans coûts) : lever `OWNER_ONLY_STOCK` pour `STOCK_READ` seulement, décision parcours 2026-12-12 | T7 | à faire (après B3, B6 : `role_matrix.py`) |

## Frontend (@frontend), dans `frontend/src/v2/`

| # | Tâche | Parcours | État |
|---|---|---|---|
| F1 | Coquille v2 (route `/v2/s/:shopId`, en-tête, barre du bas, rôles) + composants Figma manquants | tous | fait (25dca6d) |
| F2 | Accueil vendeur / gérant | accueil | fait (d4d4669) |
| F3 | Nouvelle vente | nouvelle-vente | fait (0eb6206) |
| F4 | Ventes + signalement | ventes | à faire (après B3) |
| F5 | Stock : liste, nouvel article | stock | fait (1ffbd1d) |
| F6 | Stock : arrivage | stock | à faire (après B4) |
| F7 | Stock : inventaire | stock | à faire (après B7) |
| F8 | Créances vendeur et gérant | creances | à faire (après B6) |
| F9 | Tableau de bord téléphone + ordinateur, dépenses | tableau-de-bord | à faire (après B3, B8, B9) |
| F10 | Plus : fournisseurs, dépenses, réglages, vendeurs, compte | plus | à faire (après B5) |

## Contrôle (@qa)

| # | Tâche | État |
|---|---|---|
| Q1 | E2E `/v2` : vente comptant, crédit + acompte, versement, arrivage | à faire |
| Q2 | Revue visuelle écran par écran contre Figma | à faire |

## Prêt-à-porter (après validation de la v2 Textile)

| # | Tâche | Parcours | État |
|---|---|---|---|
| P1 | Page Figma « Écrans — Prêt-à-porter » : Nouvelle vente, Stock, Arrivage en violet | pret-a-porter | fait (Figma `72:4932`) |
| P2 | v2 paramétrable par profil (`textile \| apparel`) : thème, vocabulaire, unité de quantité | pret-a-porter | à faire (après Q2) |
| P3 | Champ « Détail » de ligne (serveur si absent + v2) | pret-a-porter | à faire |
