# Parcours — Nouvelle vente (Textile)

Validé avec le client le 2026-12-12. Maquettes : Figma « Gestion de boutique — Textile », page
« Écrans — Textile », cadre **Parcours — Nouvelle vente v4** (nœud `32:1478`) ; écran de référence
**04 Nouvelle vente** (nœud `10:2`). Fichier : https://www.figma.com/design/2xutM8bYzuZth76XGofYq5

> Statut : **design validé, pas encore codé.** Les numéros d'étape ci-dessous sont ceux des écrans Figma.

## Principes

- **Un seul écran de vente** : articles, paiement et total sur la même page, qui défile. La barre
  **Total** (montant + « Valider la vente ») reste collée en bas.
- La **barre de navigation du bas est cachée** pendant une vente ; on sort par **‹** en haut.
- La **recherche d'article est une fenêtre (modal)** posée sur l'écran de vente. Elle sert seulement
  à chercher et choisir l'article ; les réglages se font sur l'écran de vente.

## Étapes

**0. Départ.** Le vendeur touche « Nouvelle vente » (Accueil ou barre du bas).

**1. La fenêtre de recherche s'ouvre d'office** sur l'écran de vente vide : **seulement la barre de
recherche** (pas de liste des plus vendus), champ actif, clavier ouvert.
- **1 bis.** Fermée par ✕ sans article : écran vide « Aucun article pour l'instant » et un gros
  bouton « Ajouter un article ».

**2. Recherche pendant la frappe** (comme Google) : la liste se met à jour à chaque lettre, sans
bouton « Chercher » ; nom ou référence, 8 articles au plus. Un article en rupture reste visible avec
sa pastille (la vente reste possible). Courte pause (~0,3 s) avant d'interroger le serveur.
- **2 bis.** Aucun résultat : « Aucun article ne correspond à « … » ». Hors connexion : « Connexion
  nécessaire » et « Réessayer ».

**3. La carte de l'article s'ouvre sur l'écran de vente** (la fenêtre se ferme) :
- **Au mètre / Au rouleau** ;
- **Longueur** (au dixième) ;
- **Prix saisi : Prix au mètre | Prix total** — le vendeur saisit **l'un ou l'autre, jamais les deux**,
  dans un seul champ. Prix au mètre pré-rempli au prix de base ;
- la ligne de calcul ; en bas de la carte, **« Valider l'article »**.
- Tant qu'une carte est ouverte, **« Ajouter un article » est grisé** avec la raison « Validez
  d'abord l'article en cours. »
- **3 bis. Prix total** : le total tapé est **gardé exactement** ; l'application affiche le prix au
  mètre arrondi (« 3 m · ≈ 3 333 FCFA/m »).
- **3 ter. Article validé** : la carte **se replie en une ligne** (nom, calcul, montant).
  « Ajouter un article » redevient utilisable.

**4. Ajouter un autre article** : le bouton **« Ajouter un article » est collé en haut de la liste
des articles** (pas dans la barre du haut). Il rouvre la même fenêtre ; les articles déjà dans la
vente ne sont plus proposés.
- **4 bis.** La nouvelle carte s'ouvre **en haut, au-dessus des lignes repliées** : pas besoin de défiler
  pour la valider (décision du 2026-12-12). **Une seule carte ouverte à la fois.**

**5. Client et paiement, sur le même écran** (changement du 2026-12-14, après validation de la v2) :
- **Champ « Nom du client (facultatif) » toujours visible, juste au-dessus du moyen de paiement**,
  quel que soit le paiement. Mêmes propositions pendant la frappe qu'au crédit (étape 6). Vide :
  vente sans client (comptant ou Mobile Money).
- Puis trois choix, **Espèces** (d'office), **Mobile Money**, **Crédit**.
- **Champ « Numéro du client (facultatif) »** visible dès que **Mobile Money** ou **Crédit** est
  choisi. En Mobile Money, ce numéro sert aussi de numéro du paiement : un seul champ numéro à
  l'écran (il remplace l'ancien « Numéro Mobile Money »). Pas de distinction Orange / MTN.
- **5 bis. Modifier un article** : toucher une ligne repliée la rouvre en carte, à sa place ;
  « Valider l'article » la replie. Le ✕ pour **retirer** l'article est sur la carte ouverte (pas sur
  la ligne repliée, pour éviter les suppressions par erreur).

**6. Crédit** : le champ **« Nom du client »** de l'étape 5 devient **obligatoire** (une dette
sans nom ne peut pas être suivie dans Créances).
- **6 quater. Nom manquant** : à la validation d'une vente à crédit sans nom, message sous le champ
  « Le nom du client est obligatoire pour une vente à crédit. » (Figma : étape 6 quater, écran E6d). Les clients sont chargés à l'avance en
arrière-plan : les propositions (nom + numéro) s'affichent pendant la frappe. La dernière ligne est
**Ajouter « nom tapé »**.
- **6 bis. Client existant** : son numéro s'affiche, **modifiable pour cette vente seulement** (la
  fiche du client ne change pas).
- **6 ter. Nouveau client** : créé avec la vente ; **numéro facultatif** (« l'application est un
  outil, pas un maître » : le gérant décide).
- Puis **seulement l'acompte versé aujourd'hui** (0 accepté) ; « Reste à payer » est affiché.
  Pas de mode d'acompte, de rappel ni de conditions.

**Valider la vente.** Si une carte complète est encore ouverte, elle est **validée
automatiquement** et la vente part. S'il manque quelque chose, le message s'affiche sous le champ
concerné et rien n'est enregistré.

**7. Quitter avant de valider** : ‹ alors que la vente a des articles → « Abandonner cette vente ? »
avec **Continuer la vente** / **Abandonner** (retour à l'Accueil).

**8. Vente enregistrée** : numéro du reçu, total (à crédit : versé et reste), articles vendus ;
**Imprimer** ou **Partager** le reçu ; « Nouvelle vente » recommence à l'étape 1.
- Le bouton de retour en haut dit clairement **« Retour à l'accueil »** (plus une simple flèche).
- Bouton **« Voir le détail de la vente »** : ouvre directement la fiche de cette vente dans
  Ventes (changement du 2026-12-14).

## Conséquences pour le code (à faire)

- Frontend : fenêtre de recherche, carte repliable avec « Valider l'article », choix du prix
  (au mètre / total), trois paiements, crédit à saisie de nom avec propositions, boîte
  « Abandonner cette vente ? », barre du bas cachée pendant la vente ; retrait des raccourcis de
  longueur de l'écran.
- Serveur : un seul mode « Mobile Money » à numéro facultatif (aujourd'hui « Orange Money » et
  « MTN Mobile Money » exigent une référence) ; ligne de vente au prix total saisi ; client créé
  avec la vente, numéro facultatif ; acompte sans mode de paiement.
