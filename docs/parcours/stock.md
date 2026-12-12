# Parcours — Stock (Textile)

Décidé avec le client le 2026-12-12. Maquettes : Figma « Gestion de boutique — Textile », page
« Écrans — Textile », cadre **Parcours — Stock** (nœud `45:1813`) ; écran de référence **05 Stock** (nœud `12:385`).
Fichier : https://www.figma.com/design/2xutM8bYzuZth76XGofYq5

> Statut : **décidé, pas encore codé.** Même logique que Nouvelle vente (fenêtre de recherche,
> carte « Valider l'article » qui se replie en ligne, propositions pendant la frappe).

## Principes

- **Un seul écran Stock** : la liste des articles et leur stock actuel. Pas d'onglets.
- Au-dessus de la liste, **pour le gérant seulement** : **« Nouvel arrivage »** (bouton principal),
  **« Ajouter un article »** et **« Faire l'inventaire »**.
- **Le vendeur** voit la même liste et les quantités, **sans les boutons**, sans coûts.
- **Arrivage : gérant uniquement.**
- La **longueur d'un rouleau est fixée par tissu** (sur la fiche de l'article) ; le stock s'affiche
  en « 6 rouleaux + 20 m ».

## Étapes

**0. Liste du stock.** Trois chiffres (Références, À surveiller, Ruptures ; un appui filtre la liste),
« Rechercher un tissu » (pendant la frappe), puis la liste par tissu → couleurs, avec pastille de
couleur, quantité et pastille Rupture / Stock bas. Un appui sur une couleur déplie son détail.

**1. Nouvel arrivage — en-tête.** **Fournisseur** (propositions pendant la frappe, dernière ligne
« Ajouter « nom » ») et **N° du bon** (facultatif). Puis « Ajouter un tissu ».

**2. Ajouter un tissu** : la **même fenêtre de recherche** que Nouvelle vente. Chaque résultat
montre le stock actuel et le prix de vente au mètre. Dernière ligne : **« Nouveau tissu ? Créer la
fiche »** (→ étape 6).

**3. Carte du tissu reçu** (sur l'écran d'arrivage) :
- **Au mètre / En rouleaux (30 m)** — en rouleaux, la longueur vient de la fiche du tissu ;
- **Quantité reçue** — pas de raccourcis (15 m, 30 m…) ;
- **Prix du lot** — **uniquement le prix total** du lot (pas de prix au mètre saisi) ;
- calcul : « Soit 1 050 F/m · vente 1 500 F/m » ;
- **« Valider l'article »** : la carte se replie en ligne ; toucher la ligne la rouvre ; le ✕ pour
  retirer est sur la carte ouverte. Une seule carte ouverte à la fois.

**4. Frais, paiement, validation.**
- **Frais** (montant + détail facultatif, ex. « Transport & portage ») : **ajoutés au coût au mètre
  de chaque tissu, répartis selon la valeur de chaque lot** (ex. 20 000 F de frais : le Tergal passe
  de 1 050 à ≈ 1 119 F/m). L'écran affiche le coût au mètre frais compris de chaque tissu.
- **Paiement fournisseur** : **Payé en entier** ou **À crédit** ; à crédit, « Acompte déjà versé »
  et « Reste à payer au fournisseur » calculé.
- Barre du bas : **Coût total du bon** (dont frais) et **« Valider l'arrivage »**. Le stock augmente.

**5. Inventaire.** Tous les articles avec **la quantité comptée à côté, modifiable** (rouleaux +
mètres, pré-remplie avec le stock actuel). La recherche permet de **compter un tissu à la fois** ;
on peut aussi tout compter d'un coup. Les lignes modifiées sont mises en évidence. En bas :
**« Valider l'inventaire (n changements) »**.
- **5 bis. Confirmation** : fenêtre qui liste **les articles modifiés, ancienne → nouvelle valeur**
  et l'écart ; le gérant **confirme** (ou revient corriger).

**6. Ajouter un article** : tissu, couleur (nom + pastille), longueur d'un rouleau, prix de vente au
mètre, alerte « stock bas » (facultatif). « Enregistrer ».

## Conséquences pour le code (à faire)

- Écran Stock sans onglets Stock / Articles ; actions du gérant au-dessus de la liste.
- Arrivage textile : prix du lot total, frais répartis au prorata de la valeur des lots dans le coût
  au mètre, fournisseur à saisie avec propositions, crédit fournisseur avec acompte.
- Longueur de rouleau sur la fiche du tissu.
- Inventaire en une page avec confirmation des écarts.
