# Parcours — Motos (écarts par rapport à Textile)

Décidé avec le client le 2026-12-14. Les Motos **réutilisent l'interface v2 Textile** ; ce
document ne décrit que ce qui diffère. Tout écran non cité ici est identique à son parcours
Textile (`docs/parcours/accueil.md`, `ventes.md`, `creances.md`, `tableau-de-bord.md`, `plus.md`).

> Statut : **codé (M2, M3 du plan `docs/specs/textile-v2-plan.md`), à côté de la v1** — l'app
> Motos (`npm run dev:motos`) sert la v2 sur `/v2/s/:shopId`, la v1 reste inchangée ; les
> déplacements (M4) restent à faire. Maquettes : page Figma « Écrans — Motos »
> (nœud `83:4932`, mode de thème « Motos ») : cadres **Parcours — Nouvelle vente (Motos)**
> `83:4933`, **Parcours — Stock (Motos)** `83:5400` et **Parcours — Ventes (Motos)** `89:2663`
> (liste, recherche par châssis, détail d'une vente), copies des parcours Textile avec les écarts
> ci-dessous ; les autres écrans sont identiques à Textile. Code après validation de la v2 Textile, en
> rendant la v2 paramétrable par profil (`textile | apparel | motos`), sans duplication.

## Principes

- **Mêmes écrans v2** que Textile pour le gérant et le vendeur : Accueil, Nouvelle vente,
  Ventes, Stock, Créances, Tableau de bord, Plus.
- **Couleurs** : bleu Motos (`#0B5D7A`, déjà la couleur par défaut de `tokens.css`), même
  typographie, mêmes composants.
- **Un article = marque + modèle** (+ cylindrée facultative). **Pas de catégorie affichée**
  (décision client du 2026-12-14).
- **On vend à l'unité : une moto par ligne de vente.**

## Nouvelle vente (écart)

- La recherche en fenêtre affiche les modèles avec le **nombre de motos en stock à Garoua**.
  **Pas de vente sans stock** (règle actuelle gardée) : un modèle à 0 est marqué « Rupture » et
  ne peut pas être ajouté.
- Carte d'une moto : **couleur** (choix parmi 5 : Rouge, Noir, Bleu, Blanc, Gris — décision
  client du 2026-12-14, d'autres au besoin), **numéro de châssis** (facultatif ; s'il est saisi,
  il doit être unique), **prix total** de la ligne. **Pas de numéro de moteur** : au plus le
  châssis (décision client du 2026-12-14).
- **Prix libre, comme Textile** : le prix de base est proposé, le vendeur le modifie. Plus de
  prix minimum ni de demande de prix au gérant dans la v2 Motos.
- Quantité : toujours 1 par ligne ; vendre deux motos du même modèle = deux lignes (chacune
  son châssis).
- Tout le reste est identique : carte en haut, une seule carte ouverte, Espèces / Mobile Money
  / Crédit, client créé à la volée, acompte.

## Ventes, détail d'une vente (écart)

- La ligne repliée et le reçu montrent **couleur et châssis** (« Châssis non saisi » sinon).
- Recherche par numéro de châssis dans la liste des ventes du gérant.

## Stock (écart)

- Quantités **en motos** ; « À surveiller » en haut ; vendeur sans boutons, coûts ni filtre.
- **Trois lieux** gardés (Garoua-Boulaï, Ngaoundéré : entrepôts ; Garoua : boutique).
- **Lecture du stock par lieu** (décision client du 2026-12-14) : en haut de l'écran, le choix
  du lieu (Garoua · Garoua-Boulaï · Ngaoundéré · Tous) ; en dessous, les articles de ce lieu
  et leur quantité. Écran alternatif dessiné à côté de l'écran actuel pour comparer.
- **Liste à plat** : une ligne par article, « Marque Modèle » (ex. « Haojue HJ125 »), sans
  titres de marque ni filtre de marque ; la barre de recherche par nom suffit.
- **Ajouter un article** : marque, modèle, cylindrée (facultatif), prix de vente, coût
  (facultatif). Pas de catégorie. Pas de pastille ni de longueur.
- **Arrivage** : même écran que Textile (coûts répartis, crédit fournisseur), lignes en nombre
  de motos par modèle ; **lieu de réception au choix** : Garoua par défaut, ou Garoua-Boulaï,
  ou Ngaoundéré.
- **Déplacements entre lieux** : voir `docs/parcours/deplacements.md`.
- **Inventaire** : comptage en motos, même parcours que Textile.

## Rôles hors v2

- **Comptable** (achats, stock, déplacements entre lieux, dépenses) : écrans actuels gardés,
  seulement restylés.
- **Chauffeur / camions** : module à venir, hors de ce chantier.

## Écarts serveur à prévoir (au codage)

- Châssis facultatif à la vente pour les Motos v2 (unique s'il est saisi).
- Prix total libre pour les Motos v2 : pas de contrôle de prix minimum ni de demande de prix.
