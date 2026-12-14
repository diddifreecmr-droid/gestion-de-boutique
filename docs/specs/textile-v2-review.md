# Revue visuelle Textile v2 contre Figma (Q2)

Revue du 2026-12-14. Figma « Gestion de boutique — Textile » (`2xutM8bYzuZth76XGofYq5`), page
« Écrans — Textile ». Captures de l'application : `e2e/tests/v2/visual/screens.spec.ts` (gérant et
employée de « Démo Tissus », 360 × 800 et 1280 × 800, images dans `e2e/test-results/`, non suivies).
Seul l'aspect a été corrigé (mise en page, tailles, couleurs, icônes) : ni parcours ni libellés de
boutons changés (L1 après livraison).

| Écran | Nœud Figma | Différences trouvées | Corrigé ? |
| --- | --- | --- | --- |
| En-tête et barres du haut (tous) | `11:101` AppHeader, `10:3` TopBar | Hauteur 56 px au lieu de 64 ; retour en flèche ← au lieu de ‹ (ChevronLeft) | Oui (8dbba70) |
| 02 Accueil | `11:100` | Tuiles Encaissé / À recevoir : « 37 000 FCFA » débordait de la tuile à 360 px | Oui : « FCFA » passe à la ligne (8dbba70) |
| 04 Nouvelle vente | `10:2`, parcours `32:1478` | Paiement en grille 2 colonnes au lieu d'une pastille par ligne avec ✓ à droite ; icône Mobile Money (Smartphone au lieu de Wallet) ; libellé « Prix saisi » absent | Oui (8dbba70) |
| 03 Ventes | `11:344` | Chiffres Vendu / Encaissé en 40 px (Figma 28 px, « Amount ») : le montant se coupait sur 3 lignes | Oui (8dbba70) |
| 06 Créances (gérant) | `12:706`, `60:3569` | Montant dû des clients en noir demi-gras au lieu de violet gras | Oui (8dbba70) |
| Créances (vendeur), versement | `59:3300` | Modes de paiement en grille, icône Smartphone | Oui, comme la vente (8dbba70) ; idem paiement fournisseur |
| 08 Plus | `13:761` | Libellés des tuiles demi-gras au lieu de gras ; pictogramme 40 px au lieu de 48 ; icônes ChartNoAxesColumn / Truck au lieu de LayoutGrid / ShoppingCart | Oui (8dbba70) |
| 07 Tableau de bord (téléphone) | `13:684` | 7e barre (aujourd'hui) poussée hors de la carte par son montant ; barres de 24 px au lieu de 28 ; « en FCFA » coupé | Oui (8dbba70) |
| Tableau de bord (ordinateur) | D0 `64:4307` | Contenu limité à 600 px : chiffres coupés, barres sur les blocs voisins | Oui : 1216 px sur ordinateur (8dbba70, ajusté ensuite) |
| 05 Stock | `12:385` | Aucun écart d'aspect hors points ci-dessous | — |

## Écarts laissés, avec la raison

- **Montants « F » dans Figma** (listes, tuiles) contre « FCFA » dans l'application, et « FCFA » plus
  petit dans la carte du jour : règle de `design-system.md` § 3.2 (le format FCFA l'emporte).
- **Libellés tronqués à 360 px** (« Créanc… » dans la barre du bas, « Prix au mètre » et
  « Faire l'inventaire » sur deux lignes) : Figma dessine en 390 px ; le texte reste ≥ 16 px
  (§ 9, P2). La barre du bas est un composant partagé avec la v1.
- **Échantillons de couleur** (ronds de tissu dans la recherche, la carte d'article, le stock) :
  aucune couleur ni photo de tissu dans les données ; à ajouter au modèle avant de les dessiner.
- **Logo de l'en-tête** 32 px au lieu de 40 : jeton `--logo-sm` partagé avec la v1.
- **Aides sous les champs** (« Au dixième… », « Base : … ») : placées au-dessus du champ par le
  composant partagé `Field` (choix du design system).
- **Ventes** : sélecteur du jour et filtres Toutes / Annulées au lieu de la recherche et de
  « Aujourd'hui ▾ » + « Filtres », « Vendu aujourd'hui » au lieu de « Vendu le 10/12 » : parcours
  décidé (« une simple liste, par jour », `docs/parcours/ventes.md`), comportement non modifié.
- **Stock** : filtres « Afficher » et flèche de détail sur chaque ligne ; **Nouvelle vente** :
  « Effacer » dans la recherche, stock en mètres vu par l'employée, pas de « Plus de détails » ;
  **Tableau de bord** : en-tête et barre du bas gardés (Figma : barre du haut seule) — comportements
  codés, gardés (consigne « garder l'existant »).
- **Créances** : numéro affiché « +237677451232 » au lieu de « 6 77 45 12 32 » : format des
  numéros non défini dans le design system, à décider.
