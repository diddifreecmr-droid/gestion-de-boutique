# Parcours — Prêt-à-porter (écarts par rapport à Textile)

Décidé avec le client le 2026-12-12. Le Prêt-à-porter **réutilise l'interface v2 Textile** ; ce
document ne décrit que ce qui diffère. Tout écran non cité ici est identique à son parcours
Textile (`docs/parcours/accueil.md`, `ventes.md`, `creances.md`, `tableau-de-bord.md`, `plus.md`).

> Statut : **codé (2026-12-14)**, à côté de la v1 : v2 sur `/v2/s/:shopId` de l'app Prêt-à-porter
> (`npm run dev:apparel`), paramétrée par `frontend/src/v2/profile/` ; « Détail » = `lines[].note`
> (120 caractères, migration 0029). Écarts : la référence nomme la déclinaison (« Chemise homme —
> Gris », rangée sous « Chemise homme ») et le formulaire suit Figma (alerte stock bas, pas de
> coût : le coût vient des arrivages). Maquettes : page Figma « Écrans — Prêt-à-porter »
> (nœud `72:4932`, mode de thème « Prêt-à-porter ») : cadres **Parcours — Nouvelle vente
> (Prêt-à-porter)** `72:4933` et **Parcours — Stock (Prêt-à-porter)** `72:5400`, copies des
> parcours Textile avec les écarts ci-dessous ; les autres écrans sont identiques à Textile. Code après validation de la v2 Textile, en
> rendant la v2 paramétrable par profil (`textile | apparel`), sans duplication.

## Principes

- **Même fonctionnement** que Textile : mêmes rôles (vendeur : ses ventes, pas de coûts ;
  gérant : tout), même parcours de vente, mêmes écrans. But : une bonne vue sur les ventes,
  le stock et les dépenses.
- **Couleurs différentes** pour distinguer l'application : violet (`#6D3FA0`, déjà défini dans
  `tokens.css` pour le profil `apparel`), même typographie, mêmes composants.
- **Un article = un nom + une référence facultative + un prix à la pièce** (règle déjà codée).
  La référence nomme la déclinaison (« Chemise homme — Gris », rangée sous « Chemise homme ») :
  validé par le client le 2026-12-14, « pour le moment ».
  Pas de couleur ni de longueur de rouleau.
- **On vend et on achète à la pièce, par lots.** Les tailles ne sont **pas** suivies dans le
  stock : les arrivages sont des lots à tailles mélangées. Si un jour le client veut un stock par
  taille, ce sera un autre chantier.

## Nouvelle vente (écart)

- Carte d'article : **nombre de pièces** (pas de « au mètre / en rouleaux »), prix saisi **à la
  pièce** ou en **prix total** de la ligne (`line_total`, comme Textile).
- Champ facultatif **« Détail »** sur la ligne, texte libre, pour noter les tailles ou le lot
  (ex. « 2 M, 1 L »). Il apparaît sur la ligne repliée, le reçu et le détail de la vente.
  Il n'a **aucun effet** sur le stock.
- Tout le reste est identique : recherche en fenêtre, carte en haut, une seule carte ouverte,
  Espèces / Mobile Money / Crédit, client créé à la volée, acompte.

## Stock (écart)

- Quantités en **pièces** ; « À surveiller » en haut ; vendeur sans boutons, coûts ni filtre.
- **Ajouter un article** : nom, référence (facultatif), prix de vente à la pièce, coût
  (facultatif). Pas de pastille, pas de longueur de rouleau.
- **Arrivage** : par article, **nombre de pièces** et **prix du lot** (total) ; coûts
  (montant + notes) répartis au prorata ; payé en entier ou à crédit avec acompte. Pas de tailles.
- **Inventaire** : identique (pièces comptées, confirmation ancien → nouveau).

## Ventes, Créances, Tableau de bord, Accueil, Plus

Identiques à Textile. Vocabulaire : « pièce(s) » partout où Textile dit « m » ou « rouleau »
(le mécanisme de vocabulaire par profil existe déjà : `core/profile/vocabulary.ts`).

## Serveur

Rien à ajouter : les ajouts faits pour la v2 Textile (famille Mobile Money, prix total, signalement
d'annulation, versement réparti, paiement fournisseur, dépenses sans catégorie, tableau de bord)
sont indépendants du profil. Seul ajout prévu : le champ **« Détail »** de ligne (texte libre,
facultatif) — à confirmer s'il n'existe pas déjà.
