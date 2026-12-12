---
title: "Gestion de boutiques — Micro-Design System"
status: approved
created: 2026-11-11
specs: specs.md
author: "@architect"
---

# Micro-Design System

> Ce document fixe l'identité visuelle et les composants atomiques. Le `@frontend` doit
> l'appliquer **strictement** : aucune couleur, taille ou espacement écrit en dur dans le code.
> Seuls les tokens ci-dessous sont autorisés, et une règle de lint le vérifie (§ 9).
> Source des contraintes : CDC § 1.3 (principes d'interface) et § 21 (lisibilité, poids), `specs.md` D18.

## 1. Principes

| # | Principe | Conséquence visuelle |
| --- | --- | --- |
| P1 | **Un écran = une tâche** | Un seul bouton principal par écran, placé en bas, en pleine largeur sur téléphone |
| P2 | **Gros boutons, gros chiffres** | Zone de toucher ≥ 48 px (56 px pour l'action principale) ; texte ≥ 16 px ; montants clés en 28 à 40 px |
| P3 | **Lisible en plein soleil** | Thème clair, contrastes AAA (≥ 7:1) pour le texte principal, aucun gris pâle sur du blanc |
| P4 | **Le minimum visible** | Les champs facultatifs sont repliés sous « Plus de détails » ; pas de décoration, d'image de fond ni d'animation |
| P5 | **Une icône a toujours un mot** | Pas de bouton fait d'une icône seule, sauf la cloche et le retour, qui gardent un libellé accessible |
| P6 | **Léger** | Polices du système (0 Ko téléchargé), icônes importées une par une, CSS issu des tokens seulement |
| P7 | **Le statut se lit sans la couleur** | Chaque statut a un mot et une icône en plus de sa couleur (daltonisme, écrans bas de gamme) |

**Thème** : clair uniquement en V1, pour la lisibilité en extérieur et la simplicité. Les tokens sont des variables CSS, donc un thème sombre pourra s'ajouter plus tard sans toucher aux composants.

## 2. Couleurs

### 2.1 Palette

Tous les contrastes ont été **calculés** selon la formule WCAG 2.1 :

| Token | Valeur | Rôle | Contraste vérifié |
| --- | --- | --- | --- |
| `--color-bg` | `#F6F7F9` | Fond de l'application | — |
| `--color-surface` | `#FFFFFF` | Cartes, champs, feuilles | — |
| `--color-text` | `#1A2230` | Texte principal, montants | 15,96 sur surface · 14,89 sur fond |
| `--color-text-muted` | `#4A5568` | Libellés secondaires, aides | 7,53 sur surface · 7,02 sur fond |
| `--color-border` | `#D5DAE1` | Séparateurs décoratifs | décoratif seulement |
| `--color-border-strong` | `#8A94A6` | Contour des champs et des contrôles | 3,06 (≥ 3, WCAG 1.4.11) |
| `--color-primary` | `#0B5D7A` | Action principale, liens, focus | blanc dessus : 7,34 |
| `--color-primary-hover` | `#084A62` | Appui sur une action principale | blanc dessus : 9,69 |
| `--color-primary-soft` | `#E3F1F6` | Sélection, fond d'un choix actif | texte primaire dessus : 6,35 |
| `--color-on-primary` | `#FFFFFF` | Texte sur la couleur primaire | — |
| `--color-success` | `#1E7A3C` | Confirmation (« Vente enregistrée ») | blanc dessus : 5,38 |
| `--color-success-text` / `-soft` | `#17602F` / `#E4F4E9` | Pastille « Soldée », « Reçu » | 6,70 |
| `--color-warning-text` / `-soft` | `#8A3B00` / `#FFF1DB` | Pastille « Stock bas », « À valider », « En route > 7 j » | 6,97 |
| `--color-warning-dot` | `#F59E0B` | Point orange de stock bas (CDC UC-STK-05) | texte foncé dessus : 7,43 |
| `--color-danger` | `#B42318` | Action destructrice (annuler, passer en perte) | blanc dessus : 6,57 |
| `--color-danger-text` / `-soft` | `#9A1C13` / `#FDE8E6` | Erreur, stock à zéro, « Annulée » | 7,01 |
| `--color-credit` | `#5B3FA6` | Marque « Crédit » (vente à crédit, créance) | blanc dessus : 7,76 |
| `--color-credit-text` / `-soft` | `#4C3391` / `#EFEAFB` | Pastille « Crédit », « Reste à payer » | 8,14 |

### 2.2 Usage

- **Le bleu pétrole (`primary`)** est réservé à l'action et à la navigation. On ne s'en sert pas pour décorer.
- **Le violet (`credit`)** désigne l'argent **qui reste dû**. Il ne sert à rien d'autre, ce qui le rend reconnaissable d'un coup d'œil : vente à crédit, reste à payer, créances.
- **Rouge et orange** suivent le CDC : point rouge pour un stock à zéro, point orange pour un stock sous le seuil, pastille orange pour un déplacement en retard ou un camion sans nouvelle.
- **Vert** = action réussie ou dossier réglé. Il ne sert jamais à embellir un montant.
- **Montants** : toujours en `--color-text`. Une marge négative passe en `--color-danger-text` **et** porte le signe « − ».

## 3. Typographie

### 3.1 Familles

```css
--font-sans: system-ui, Roboto, "Segoe UI", "Helvetica Neue", Arial, sans-serif;
--font-mono: ui-monospace, "Roboto Mono", Consolas, monospace; /* numéros de document, châssis */
```

Aucune police n'est téléchargée : Roboto est native sur Android et Segoe UI sur Windows, ce qui fait **0 Ko** de poids ajouté. Les chiffres utilisent `font-variant-numeric: tabular-nums` pour rester alignés en colonne.

### 3.2 Échelle

Le CDC impose au moins 16 px partout à l'écran ; il n'y a donc **aucune taille inférieure à 16 px**.

| Token | Taille / interligne | Graisse | Usage |
| --- | --- | --- | --- |
| `--text-body` | 16 / 24 px | 400 | Texte courant, champs, listes |
| `--text-label` | 16 / 24 px | 600 | Libellés de champ, boutons |
| `--text-lead` | 18 / 28 px | 400 | Ligne principale d'un élément de liste |
| `--text-title-sm` | 20 / 28 px | 600 | Titre de carte, de section |
| `--text-title` | 24 / 32 px | 700 | Titre d'écran |
| `--text-amount` | 28 / 36 px | 700 | Total d'une vente, reste à payer |
| `--text-kpi` | 40 / 48 px | 700 | Chiffres du jour du propriétaire |

Sur un écran de 360 px, un montant `--text-kpi` comme « 12 500 000 FCFA » doit tenir sur une ligne : la partie « FCFA » est alors affichée en `--text-title-sm`, à la suite du nombre.

### 3.3 Formats (rappel CDC § 21)

| Donnée | Format | Exemple |
| --- | --- | --- |
| Montant | espace insécable fine entre milliers + `FCFA` | `1 250 000 FCFA` |
| Date | `JJ/MM/AAAA` | `10/11/2026` |
| Heure | `HH h MM` | `14 h 32` |
| Quantité textile | virgule décimale | `2,5 m` |
| Numéro de document | `--font-mono`, inchangé | `V-000124` |

Ces formats sont produits par `shared/format/` uniquement, jamais réécrits dans un écran.

## 4. Espacement, grille, formes

### 4.1 Grille de base 8 px

| Token | Valeur | Usage type |
| --- | --- | --- |
| `--space-1` | 4 px | demi-pas : écart entre une icône et son mot |
| `--space-2` | 8 px | écart serré à l'intérieur d'un composant |
| `--space-3` | 12 px | padding vertical d'une pastille ou d'une ligne compacte |
| `--space-4` | 16 px | **marge d'écran**, padding des cartes, écart entre champs |
| `--space-5` | 24 px | écart entre sections |
| `--space-6` | 32 px | séparation de grands blocs |
| `--space-7` | 48 px | dégagement en bas pour la barre d'action |

### 4.2 Mise en page

| Breakpoint | Largeur | Disposition |
| --- | --- | --- |
| Téléphone (base) | 360 à 599 px | 1 colonne, marges de 16 px, navigation en barre du bas, action principale fixée en bas |
| Tablette | ≥ 600 px | 1 colonne centrée, contenu de 600 px au plus |
| Ordinateur | ≥ 1024 px | navigation latérale (240 px) + contenu de 960 px au plus ; formulaires à 600 px au plus ; les tableaux (stock, journal) utilisent toute la largeur |

### 4.3 Formes et profondeur

| Token | Valeur | Usage |
| --- | --- | --- |
| `--radius-sm` | 6 px | pastilles |
| `--radius-md` | 10 px | boutons, champs |
| `--radius-lg` | 14 px | cartes, feuilles du bas |
| `--radius-full` | 9999 px | compteur de la cloche, points de statut |
| `--shadow-card` | `0 1px 2px rgb(26 34 48 / 0.08)` | cartes (une seule ombre, discrète) |
| `--shadow-sheet` | `0 -4px 16px rgb(26 34 48 / 0.12)` | barre d'action fixe, feuille du bas |
| `--focus-ring` | `0 0 0 3px var(--color-surface), 0 0 0 5px var(--color-primary)` | focus clavier, toujours visible |

### 4.4 Tailles de contrôle

| Token | Valeur | Usage |
| --- | --- | --- |
| `--control-md` | 48 px | hauteur minimale de tout ce qui se touche (CDC) |
| `--control-lg` | 56 px | action principale d'un écran, choix du mode de paiement |
| `--icon-md` | 24 px | icônes standard |
| `--icon-lg` | 32 px | icônes des grosses tuiles d'accueil |

### 4.5 Mouvement

`--duration-fast: 120ms`, `--easing: ease-out`. Ces valeurs servent seulement aux changements d'état (couleur au toucher, ouverture de « Plus de détails »). Aucune animation d'entrée, de chiffre ni de décor. Avec `prefers-reduced-motion: reduce`, la durée passe à 0.

## 5. Icônes

- **Lucide** (`lucide-react`), chaque icône importée une par une, ce qui garde un faible poids. Trait de 2 px, taille `--icon-md`.
- Une icône est toujours accompagnée d'un mot (P5). Couleur : `currentColor`.
- Jeu de référence : `ShoppingCart` vente · `Wallet` versement · `Package` stock · `Truck` camion · `ArrowLeftRight` déplacement · `Receipt` dépense · `ShoppingBag` achat · `Users` clients · `Bell` alertes · `WifiOff` hors connexion · `Printer` imprimer · `Share2` partager · `History` journal · `Settings` réglages.

## 6. Composants atomiques

Chaque composant vit dans `frontend/src/shared/ui/` (un fichier par composant, 200 lignes au plus) et ne consomme que des tokens.

### 6.1 Button

| Variante | Fond / texte | Bordure | Usage |
| --- | --- | --- | --- |
| `primary` | `primary` / `on-primary` | — | **une seule par écran** : Valider, Nouvelle vente |
| `secondary` | `surface` / `primary` | `border-strong` 1 px | Imprimer, Partager, Ajouter une ligne |
| `ghost` | transparent / `primary` | — | Plus de détails, Annuler la saisie |
| `danger` | `danger` / blanc | — | Annuler une vente, Passer en perte (toujours suivi d'une confirmation) |

- Tailles : `md` = 48 px, `lg` = 56 px (action principale). Padding horizontal `--space-4`, libellé en `--text-label`, icône à gauche et `--space-2` d'écart.
- Sur téléphone, l'action principale est en pleine largeur dans une **barre fixée en bas** (`surface` + `--shadow-sheet`, padding `--space-4`, avec la marge de sécurité basse de l'écran).
- États : appui → `primary-hover` ; désactivé → opacité 0,5 et une raison affichée sous le bouton (jamais un bouton grisé sans explication) ; chargement → libellé remplacé par « Envoi… », double appui bloqué.
- Variante métier : le bouton Valider devient « Demander l'accord du propriétaire » (UC-VEN-03), en `secondary`.

### 6.2 Field (Input, Amount, Select)

- **Libellé toujours au-dessus** (`--text-label`) ; jamais un placeholder qui sert de libellé. Seule exception (audit UX du 13/11/2026) : un contrôle compact sans saisie de texte peut porter son libellé **à gauche, sur la même ligne** (`Field` / `QuantityStepper` avec `inline`) ; l'aide passe sous la ligne, la ligne passe à la ligne si la place manque, le libellé reste relié (`htmlFor`).
- Champ : hauteur 48 px, fond `surface`, bordure 1 px `border-strong`, `--radius-md`, padding `--space-3` × `--space-4`.
- Focus : bordure 2 px `primary` + `--focus-ring`. Erreur : bordure 2 px `danger`, message en `danger-text` sous le champ, avec l'icône `AlertCircle` et un texte clair (« Le prix est vide »).
- **AmountField** : `inputmode="numeric"`, suffixe fixe « FCFA » en `text-muted`, séparateur de milliers inséré pendant la frappe, valeur en `--text-lead` gras.
- **QuantityStepper** : boutons − et + de 48 px de chaque côté de la valeur ; « Stock disponible : 4 » affiché dessous en `text-muted`. Variante `inline` (ligne d'une vente, § 7.1) : « Quantité » à gauche, − 1 + à droite, sur une ligne.
- **ChoiceChips** (mode de paiement, type de dépense, taille) : boutons de 56 px de haut, 2 par ligne sur téléphone. Le choix actif est en `primary-soft` avec une bordure 2 px `primary` et une icône `Check`. **Paiement d'une vente** (audit UX du 13/11/2026, remplace « le dernier mode utilisé est présélectionné ») : « Espèces » est présélectionné ; seuls « Espèces », les 2 premiers autres modes actifs de la boutique et « À crédit » (module Créances) sont montrés ; les autres modes et « Répartir sur plusieurs modes » sont derrière un bouton `ghost` « Autre mode » (`aria-expanded`). Un mode choisi parmi les autres reste affiché quand on referme.
- **Période et filtres d'une liste** (Ventes, Dépenses ; audit UX du 13/11/2026) : **une seule ligne** de deux boutons `secondary` 48 px — « Aujourd'hui ▾ » (nom accessible « Période : Aujourd'hui », s'élargit) et « Filtres » (icône `SlidersHorizontal`, « Filtres (2) » quand des filtres sont actifs). Chacun ouvre son panneau dans le flux, sous la ligne, un seul à la fois : le choix de la période (ChoiceChips Aujourd'hui, 7 derniers jours, Ce mois-ci, Autres dates) se referme dès qu'un choix est fait, sauf « Autres dates » qui montre « Du » / « Au ». Pendant une recherche (toutes dates), seul « Filtres » reste. Composant d'écran partagé : `features/expenses/PeriodBar.tsx`. La recherche des ventes garde son libellé au-dessus mais sans ligne d'aide ; elle ne parle de châssis que si le profil saisit un n° de châssis.
- **Switch** (interrupteur marche / arrêt, ex. modules d'une boutique dans la console) : toute la ligne est la cible, 56 px de haut, fond `surface`, bordure 1 px `border`, `--radius-md` ; libellé `--text-lead` gras à gauche, phrase d'aide facultative dessous en `text-muted` (dépendance, effet), puis le mot « Activé » / « Désactivé » et la piste (48 × 28 px, `--radius-full`) : `primary` activé, `border-strong` désactivé, pastille `surface`. Motif ARIA `switch` (`aria-checked`). Un réglage qui ne se change pas n'a pas d'interrupteur grisé : les modules toujours actifs sont dits sur **une seule ligne** `text-muted` (« Toujours actifs : Socle, Journal, Catalogue et stock, Ventes ») ; un module à venir est une ligne de `ListCard` avec la pastille « Bientôt », sans interrupteur (13/11/2026).
- **Disclosure « Plus de détails »** : bouton `ghost` en pleine largeur avec un chevron ; une fois ouvert, les champs facultatifs apparaissent dans le même flux, sans fenêtre modale.
- **SearchField** : icône loupe, effaçable, résultats dès la première lettre ; les articles les plus vendus sont proposés quand le champ est vide.
- **FilePickerButton** (photo, pièce jointe) : un `Button` `secondary` (icône `IdCard` ou `Camera`) qui ouvre le sélecteur du téléphone (appareil photo, galerie, fichiers) ; le champ natif reste masqué mais porte le même nom accessible. Pendant l'envoi : état `loading` du bouton ; en cas d'échec : message `danger-text` et bouton `ghost` « Réessayer l'envoi » (le fichier est gardé) ; succès : « Pièce enregistrée. » en `success-text` avec `CheckCircle2`. Une pièce s'ouvre par un bouton `ghost` « Voir : … » (icône `Eye`) ; une photo s'affiche dans le flux, coins `--radius-lg`, bordure `border`.

### 6.3 Card

| Variante | Contenu | Style |
| --- | --- | --- |
| `KpiCard` | libellé (`text-muted`), montant (`--text-kpi`), comparaison avec hier (flèche + %, en mots : « +12 % par rapport à hier ») | `surface`, `--radius-lg`, padding `--space-4`, `--shadow-card` ; toute la carte s'ouvre d'un appui (UC-TDB-04) |
| `ListCard` | une ligne d'élément : titre `--text-lead`, sous-ligne `text-muted`, montant à droite, pastille de statut | hauteur ≥ 64 px, séparateur `border` entre les lignes |
| `ActionTile` | grosse tuile d'accueil par rôle : icône `--icon-lg` + mot | 2 par ligne, hauteur 96 px, `surface`, bordure `border` |
| `SummaryCard` | « Total : 800 000 — Versé : 200 000 — Reste à payer : 600 000 » | lignes alignées à droite, le reste à payer en `credit-text` + `--text-amount` |
| `ListCardDetailRow` (13/11/2026) | ligne de `ListCard` qui se déplie sur place : titre `--text-lead`, chiffre à droite (`--text-lead` gras, libellé `text-muted` facultatif : « En stock 4 »), pastille dessous, chevron `primary` ; le détail (lieux, prix, actions) s'ouvre sous la ligne d'un appui | même ligne ≥ 64 px que `ListCard` ; détail en padding `--space-4` ; motif ARIA « disclosure » (`aria-expanded`), détail monté seulement ouvert. Usage : liste du stock |
| `CollapsibleSection` (13/11/2026) | section repliable : titre `--text-title-sm` (+ résumé d'une ligne `text-muted` facultatif), chevron `primary` à droite ; contenu dans le même flux une fois ouvert | en-tête carte (`surface`, `--radius-lg`, `--shadow-card`) de 56 px au moins, bouton dans le titre (`h2`/`h3`, motif « accordéon ») ; contenu monté seulement ouvert. Usage : « le reste à un appui » du tableau de bord |

**Règle « l'essentiel au premier coup d'œil »** (audit UX du 13/11/2026, téléphone 360 × 800) : sur un écran de liste ou de chiffres, ce qui sert chaque jour est visible sans défiler ; le reste est à **un appui** (`Disclosure`, `ListCardDetailRow`, `CollapsibleSection`), jamais en grosses tuiles avant la liste.

### 6.4 Badge (pastille de statut)

Hauteur 28 px, `--radius-sm`, padding `--space-1` × `--space-2`, `--text-label`. Toujours **mot + icône**, la couleur ne suffit jamais seule (P7).

| Statut | Couleurs | Icône |
| --- | --- | --- |
| Crédit, En cours (créance) | `credit-soft` / `credit-text` | `Clock` |
| Soldée, Reçu, Validée, Livré | `success-soft` / `success-text` | `CheckCircle2` |
| Stock bas, À valider, En route (retard), Reçu en partie | `warning-soft` / `warning-text` | `AlertTriangle` |
| Annulée, Rejetée, En perte, Rupture | `danger-soft` / `danger-text` | `XCircle` |
| Hors connexion (provisoire) | `bg` / `text-muted`, bordure `border-strong` | `WifiOff` |
| Bientôt (module à venir, console) | `bg` / `text-muted`, bordure **pointillée** `border-strong` | `Hourglass` |

**Pastille de stock de l'employé** (décision du 2026-11-15, Prêt-à-porter et Textile : stock réservé au gérant) : à la vente, l'employé ne voit **aucun chiffre** de stock, seulement `StockStatusBadge` — « En stock » (`success`), « Stock bas » (`warning`), « Rupture » (`danger`), servie par `stock_status` de `GET /articles`. Elle remplace le sous-titre « Stock à … : 4 » de la recherche et la ligne « Stock disponible » de la carte (« Stock : [En stock] »). « Rupture » n'empêche jamais d'ouvrir la ligne : la vente n'est jamais refusée pour manque de stock (le gérant régularise, « Stock à vérifier »). Motos inchangé (chiffres, rupture bloquante).

Un élément annulé (RG-T03) garde sa ligne : le texte passe en `text-muted` et barré, sauf la pastille « Annulée » et la mention « Annulé le … par … — motif : … ».

### 6.5 Messages

| Composant | Rôle | Style |
| --- | --- | --- |
| `Toast` | Retour après une action : « Vente enregistrée — reçu n° V-000124 » | en haut, `success`/blanc ou `danger`/blanc, 48 px minimum, reste 4 s ; les erreurs restent jusqu'à ce qu'on les ferme |
| `Banner` | État durable : « Connexion nécessaire », maintenance annoncée | pleine largeur sous la barre du haut, `warning-soft` / `warning-text`, icône `WifiOff` |
| `ConfirmDialog` | Annulation, passage en perte, déconnexion avec saisies en attente (double confirmation) | feuille du bas sur téléphone ; motif obligatoire dans un champ ; bouton `danger` à droite, « Retour » en `secondary` |
| `EmptyState` | Liste vide | une phrase + l'action utile (« Aucune vente aujourd'hui » + « Nouvelle vente ») |
| `Skeleton` | Chargement | blocs `border`, sans scintillement animé |

### 6.6 Navigation

- **Barre du haut** (56 px) : **logo de la boutique** (§ 6.7, `--logo-sm`) à gauche du nom de la boutique, qui s'ouvre en liste quand il y en a plusieurs (UC-SOC-03) ; cloche avec compteur (pastille `danger`, `--radius-full`) ; flèche de retour sur les écrans de détail.
- **Accès « Mon compte »** (décision du 11/11/2026) : bouton icône `CircleUser` + mot « Compte » dans la barre du haut, à droite de la cloche, **pour tous les rôles**. Il ouvre « Mon compte » : version de l'application, « Recharger la dernière version », changer mon code, se déconnecter. Depuis la page d'accueil minimale (12/11/2026, § 7.3), la page d'accueil n'a plus de bouton « Mon compte » : la barre du haut suffit ; depuis l'audit UX du 13/11/2026, c'est **le seul** accès (ni tuile dans « Plus », ni entrée dans « Réglages »). Il ne compte pas dans les 5 entrées de la barre du bas.
- **Barre du bas** (téléphone) : au plus 5 entrées (CDC § 17.4), icône + mot, 64 px de haut. Entrée active en `primary` avec un trait de 3 px au-dessus. Les droits manquants ne s'affichent pas du tout.
- **Navigation latérale** (ordinateur ≥ 1024 px) : mêmes entrées, plus le contenu de « Plus » déplié.

### 6.7 Logo de la boutique et filigrane (décision client du 2026-11-24)

Chaque boutique peut avoir son logo, envoyé par le gérant (Réglages → Réglages de la boutique → « Logo de la boutique »). Composants : `ShopLogo`, `ShopWatermark` (`shared/ui`).

| Élément | Règle |
| --- | --- |
| Logo envoyé | image JPG ou PNG réduite côté client à **512 px** au plus (PNG, transparence gardée) ; affichée en `object-contain` dans un carré arrondi, fond `surface` |
| Tailles | `--logo-sm` 32 px (barre du haut), `--logo-md` 64 px (aperçu des réglages), `--logo-lg` 128 px (filigrane) ; arrondi `--radius-sm` / `--radius-md` / `--radius-lg` |
| **Logo générique** | sans logo, image illisible ou lien expiré : badge `primary` / `on-primary`, **initiales** (2 premiers mots du nom, capitales, gras) ; texte `body` (sm), `title` (md), `kpi` (lg). Jamais d'image cassée |
| Accessibilité | dans la barre du haut, le logo est décoratif (`alt=""` / `aria-hidden`) : le nom est écrit à côté. Dans les réglages, l'aperçu est nommé (« Logo de la boutique », « Logo générique (initiales) ») |
| **Filigrane** | le logo (`--logo-lg`), ou le logo générique **avec le nom** dessous (`title`, gras), centré au fond de l'écran, `fixed` derrière le contenu (`-z-10` dans la coquille `isolate`), opacité `--opacity-watermark` (**0,12**, décision du 2026-12-12 : plus visible ; au plus fort du logo, un texte `primary` posé directement sur le fond garde 4,5:1 en Textile, 5,7:1 en Motos — ne pas dépasser), `pointer-events: none`, `aria-hidden`. Les cartes, opaques (`surface`), le recouvrent : le contraste du texte est inchangé |
| Réglage | aperçu `--logo-md` + aide ; bouton `FilePickerButton` « Envoyer le logo » / « Changer le logo » ; bouton `ghost` « Retirer le logo » (retour aux initiales). La barre du haut et le filigrane changent aussitôt |

## 7. Écrans de référence

### 7.1 Nouvelle vente (téléphone, 360 px)

```
┌──────────────────────────────────┐
│ ←  Nouvelle vente        🔔 2    │  barre du haut 56 px
├──────────────────────────────────┤
│ Article                          │
│ ┌──────────────────────────────┐ │
│ │ 🔍 Haojue HJ125-8            │ │  48 px
│ └──────────────────────────────┘ │
│ Stock disponible à Garoua : 4    │  text-muted
│                                  │
│ Quantité        [ − ]  1  [ + ]  │
│                                  │
│ Prix                             │
│ ┌──────────────────────────────┐ │
│ │ 780 000                 FCFA │ │  AmountField
│ └──────────────────────────────┘ │
│                                  │
│ Paiement                         │
│ ┌─────────────┐ ┌─────────────┐  │
│ │✓ Espèces    │ │ Orange Money│  │  ChoiceChips 56 px
│ └─────────────┘ └─────────────┘  │
│ ┌─────────────┐ ┌─────────────┐  │
│ │ MTN MoMo    │ │ À crédit    │  │
│ └─────────────┘ └─────────────┘  │
│      … Autre mode                │  ghost : autres modes, répartition
│      ⌄ Plus de détails           │  ghost : client, référence, note
├──────────────────────────────────┤
│ Total               780 000 FCFA │
│ ┌──────────────────────────────┐ │
│ │       ✓ Valider la vente     │ │  primary lg 56 px, barre fixe
│ └──────────────────────────────┘ │
└──────────────────────────────────┘
```

Les 4 gestes du CDC sont : choisir l'article, ajuster le prix, choisir le paiement, valider.

Audit UX du 13/11/2026 (téléphone 360 × 800 d'abord) :

- « Espèces » est choisi d'avance : une vente comptant d'un article se fait en 2 gestes (article, valider). Le total et « Valider la vente » restent toujours visibles (barre collée en bas, au-dessus de la barre de navigation).
- La recherche d'article parle avec les champs du profil (« Cherchez par marque ou modèle » en Motos, « … par nom, référence ou marque » en Prêt-à-porter ; « … par nom ou référence » sinon) ; jamais « modèle » hors Motos.
- Les articles en rupture restent visibles, marqués « Rupture », mais **après** ceux en stock.
- Le titre d'une ligne n'affiche pas deux fois le même mot (« Robe Bleu Marine Robe » → « Robe Bleu Marine ») ; le reçu garde le nom figé par le serveur.
- Sur la carte d'une ligne, « Quantité − 1 + » tient sur une ligne et les détails par unité sont sous « Détails de l'article ».

### 7.2 Tableau de bord du propriétaire

Écran à part depuis le 12/11/2026 (`/s/{id}/tableau-de-bord`, specs § 15.1) : ouvert par l'appui sur « Ventes du jour » de l'accueil (§ 7.3) et par la tuile « Plus → Tableau de bord », **seulement si le module `dashboard` de la boutique est actif** ; sinon aucune entrée, et l'adresse est introuvable.

```
┌──────────────────────────────────┐
│ Motos Garoua ▾           🔔 3    │
├──────────────────────────────────┤
│ Période                          │
│ [✓ Aujourd'hui ] [ Hier        ] │  ChoiceChips
│ [ Ce mois      ] [Autre période] │  → semaine, mois dernier, libre
│ ┌──────────────────────────────┐ │
│ │ Ventes du jour               │ │
│ │ 2 340 000 FCFA               │ │  --text-kpi
│ │ 3 ventes · ↑ 12 % / hier     │ │
│ └──────────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │ Argent encaissé du jour      │ │
│ │ 1 100 000 FCFA               │ │
│ └──────────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │ Marge du jour                │ │
│ │ 610 000 FCFA                 │ │
│ └──────────────────────────────┘ │
│      ⌄ Voir aussi au CMP         │
│ ┌ Dépenses et résultat       ⌄ ┐ │  CollapsibleSection (repliée)
│ ┌ Créances                   ⌄ ┐ │
│ ┌ Stock                      ⌄ ┐ │
│ ┌ Camions                    ⌄ ┐ │
│ ┌ Alertes en attente         ⌃ ┐ │  ouverte : rien ne s'y cache
├──────────────────────────────────┤
│ Accueil Ventes Stock Camions Plus│  barre du bas 64 px
└──────────────────────────────────┘
```

Audit UX du 13/11/2026 : en haut, **trois chiffres seulement** (ventes, argent encaissé, marge) ; « Jour par jour » (périodes de plusieurs jours), dépenses et résultat, créances, stock et camions sont repliés derrière leur titre, un appui les ouvre. Le bloc d'un module éteint reste absent (titre compris).

**Coûts et marges (2026-11-15, propriétaire seul)** — section repliée « Coûts et marges », après « Jour par jour » ; ouverte, elle lit `GET /dashboard/margins` pour la période choisie (coûts figés à la vente, ventes annulées exclues ; lignes sans coût signalées en `warning-text`, hors marge).

- **Téléphone** (< 1024 px) : une carte `dl` (marge totale en `--text-amount`, taux en `--text-lead`, coût des articles vendus), puis la liste « Articles qui rapportent le plus » (3 au plus, rang · nom · marge). **Aucun graphique**, aucun tableau : rien n'est téléchargé de plus.
- **Grand écran** (≥ 1024 px, point de rupture `lg`, `useWideScreen`) : en plus, chargé à la demande (`MarginsWide`, import dynamique) — partie « Tableaux » : tableaux triables « Par article », « Par tissu (toutes couleurs) » (Textile) et « Historique des derniers jours » (14 au plus) ; en Textile, colonnes **Coût / Marge au mètre** et **au rouleau** (longueur du rouleau de l'article). Partie « Graphiques », à part : barres ventes (`fill-primary`) et marge (`fill-text-muted`) par jour, SVG maison sans bibliothèque, `role="img"` et résumé en `aria-label` (le tableau « Historique » porte les mêmes chiffres).
- **En-tête triable** (`SortHeader`, `shared/ui`) : bouton pleine cellule de 48 px, `--text-label` gras, flèche `lucide` (↕ inactive, ↑/↓ active), `aria-sort` sur la colonne active ; montants alignés à droite en `tabular-nums` ; « — » pour une valeur non calculable, toujours triée en dernier. Premier appui : du plus grand au plus petit ; second : l'inverse.

### 7.3 Page d'accueil minimale (propriétaire et vendeur)

Décision client du 12/11/2026 (specs § 15.1) : rien d'autre que ceci.

```
┌──────────────────────────────────┐
│ Motos Garoua ▾           🔔 2    │
├──────────────────────────────────┤
│ ┌──────────────────────────────┐ │
│ │      ＋ Nouvelle vente        │ │  Button primary lg, pleine largeur
│ └──────────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │ Ventes du jour               │ │  KpiCard : appui → tableau de bord (§ 7.2)
│ │ 2 340 000 FCFA               │ │  si module actif, sinon « Ventes » / « Mes ventes »
│ │ 3 ventes                     │ │
│ └──────────────────────────────┘ │
│ 5 dernières ventes               │  titre de section
│ V-000124        1 540 000 FCFA   │  ListCard : numéro, client ou « Comptant »,
│ Moussa Abdou · 10 h 42  Crédit   │  heure, montant ; appui → fiche de la vente
├──────────────────────────────────┤
│ Accueil Ventes Stock Camions Plus│
└──────────────────────────────────┘
```

- Vendeur : **son** total et **ses** 5 dernières ventes (filtrées par le serveur), jamais de coût ni de marge.
- États : chargement `Skeleton` ; hors connexion « Connexion nécessaire pour afficher les ventes du jour. » + « Réessayer » (aucun chiffre) ; aucune vente : « Aucune vente aujourd'hui ».
- Titre de page « Accueil » gardé pour les lecteurs d'écran seulement (le nom de la boutique est dans la barre du haut).
- Comptable et chauffeur : leur accueil simple (titre, salutation, leurs tuiles et chiffres), sans bouton de vente.

### 7.4 Panier multi-lignes — Prêt-à-porter (Lot 3, T40 ; simplifié le 2026-11-15)

> **Simplifié (décision client du 2026-11-15)** : un article = **un nom** + **SKU facultatif** (champ « SKU (référence) », sous « Plus de détails ») + prix ; ni taille, ni couleur, ni photo, ni catégorie, ni type, ni marque au formulaire. La vente = **une liste d'articles avec quantité et prix négocié** : les choix rapides Taille / Couleur, les lignes repliées et le « même article en deux tailles » ci-dessous sont **retirés** ; un article déjà dans la vente n'est plus proposé (on change sa quantité), toutes les cartes restent ouvertes. Le stepper n'est **jamais plafonné au stock** (vente jamais refusée) ; l'employé voit la pastille du § 6.4. Le schéma ci-dessous est conservé pour l'historique : seules les lignes Taille, Couleur et « ligne repliée » n'existent plus.

Décision client du 2026-11-13 (QC-2, specs § 15.1) : **aucune remise**. Il n'y a ni ligne « Remise », ni champ montant / %, ni sous-total : le prix se négocie **sur chaque ligne**, et le total est la somme des lignes.

```
┌──────────────────────────────────┐
│ ←  Nouvelle vente        🔔 1    │
├──────────────────────────────────┤
│ 🔍 Cherchez par nom, référence…  │  SearchField (ou grille, § 7.6)
│ ┌──────────────────────────────┐ │
│ │ Chemise lin            ✕ Ret.│ │  carte de ligne (Card surface)
│ │ Taille [S][✓M][L][XL] …      │ │  ChoiceChips compactes 48 px
│ │ Couleur [✓Blanc][Bleu] …     │ │
│ │ Quantité         [−] 2 [+]   │ │  QuantityStepper inline
│ │ Prix unitaire                │ │
│ │ [ 14 000              FCFA ] │ │  AmountField, prix de base pré-rempli
│ │ Base 15 000 · minimum 12 000 │ │  text-muted
│ │ Ligne               28 000   │ │  droite, --text-lead gras
│ └──────────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │ Robe pagne    T. 40 · Rouge  │ │  ligne repliée (déjà complète)
│ │ 1 × 17 500          17 500 ⌄ │ │
│ └──────────────────────────────┘ │
│ [ ＋ Ajouter un article ]         │  Button secondary
│ Paiement  [✓ Espèces] [OM] …     │  ChoiceChips (§ 6.2)
├──────────────────────────────────┤
│ 2 articles · Total 45 500 FCFA   │  barre fixe
│ [       ✓ Valider la vente     ] │  primary lg
└──────────────────────────────────┘
```

- **Une carte par ligne** ; seule la dernière ajoutée est ouverte, les autres se replient en une ligne (nom, taille · couleur, quantité × prix, total de ligne) et se rouvrent d'un appui (`ListCardDetailRow`).
- **Listes rapides** : tailles `XS S M L XL XXL` ou pointures `36`–`46` selon la catégorie, couleurs de la boutique en ChoiceChips ; « Autre » ouvre un champ texte. Taille et couleur restent facultatives sauf si le profil les exige.
- **Prix négocié** : `AmountField` pré-rempli avec le prix de base, modifiable à chaque ligne. Sous le **prix minimum** : message `warning-text` + `AlertTriangle` sous le champ (« Sous le prix minimum (12 000 FCFA) : la vente sera notée au journal ») ; la vente reste possible (règle du Lot 1). Si le réglage « Accord du propriétaire » est actif, le bouton devient « Demander l'accord du propriétaire » (§ 6.1).
- Le **total** de la barre fixe est recalculé à chaque modification de quantité ou de prix ; il n'y a aucun autre chiffre (pas de sous-total, pas de remise).
- **Reçu** : une ligne par article (« Chemise lin M Blanc — 2 × 14 000 = 28 000 »), puis le total ; jamais de coût ni de ligne de remise.

### 7.5 Vente textile — « Au mètre / Au rouleau » (Lot 3, T41 ; vocabulaire du 2026-11-15)

> **Vocabulaire servi** : le mot de la pièce vient du profil (`piece_label` de `GET /profile`) — « **rouleau** » en Textile. Aucun écran n'écrit « pièce » en dur : bascule « Au mètre / **Au rouleau** », stepper « Rouleaux », « Prix du rouleau », raccourcis servis « Rouleau complet (30 m) » / « Demi-rouleau », « 1 rouleau = 30 m retirés du stock », reçu « 1 rouleau (30 m) », fiche « Prix au rouleau » / « Minimum au rouleau », unité « Rouleau », chute « Bout du rouleau trop court pour la vente ». Le gérant voit « 54,9 m (≈ 10 rouleaux) » ; l'employé, la pastille seule (§ 6.4). Aucune erreur « Stock insuffisant » à l'écran : la longueur et le nombre de rouleaux ne sont jamais plafonnés au stock (vente jamais refusée, 2026-11-15). Le schéma ci-dessous garde l'ancien mot.

```
┌──────────────────────────────────┐
│ Wax Fleur de mariage             │
│ Stock : 46,9 m (≈ 8 pièces)      │  text-muted, toujours en mètres
│ ┌───────────────┬──────────────┐ │
│ │ ✓ Au mètre    │  À la pièce  │ │  SegmentedControl 56 px
│ └───────────────┴──────────────┘ │
│ [Pièce 5,49 m][½ pièce 2,7 m]    │  ShortcutChips 48 px
│ [ 1 m ] [ 2 m ] [ 3 m ]          │
│ Longueur                         │
│ [ 2,5                       m ]  │  Field décimal (dixième)
│ Prix au mètre                    │
│ [ 2 500                  FCFA ]  │  pré-rempli, modifiable
│ Ligne                  6 250     │
└──────────────────────────────────┘
```

- **SegmentedControl** (nouvel atome, `shared/ui/SegmentedControl.tsx`) : 2 segments pleine largeur, 56 px, bordure 1 px `border-strong`, `--radius-md` ; segment actif `primary-soft`, bordure 2 px `primary`, icône `Check` + mot (P7). Motif ARIA `radiogroup`. « À la pièce » n'apparaît que si l'article se vend à la pièce (on ne montre jamais ce qui n'existe pas).
- **Au mètre** : raccourcis (RG-X05, servis par `GET /profile`) en ChoiceChips 48 px — pièce complète, demi-pièce, 1, 2, 3 m ; un appui remplit la longueur ; saisie au **dixième** (« 2,55 » → erreur « Une décimale au plus (ex. 2,5) »).
- **À la pièce** : le stepper compte des pièces ; dessous en `text-muted` : « 1 pièce = 5,5 m retirés du stock » (stock tenu au dixième, QC-3).
- Le prix de base **de l'unité choisie** est pré-rempli à chaque bascule et reste modifiable (prix négocié, même avertissement sous le minimum qu'au § 7.4).
- Formats : « 2,5 m », « 1 pièce (5,49 m) » à l'écran et sur le reçu ; virgule décimale.
- **Déclarer une chute** (fiche article, bouton `secondary` `Scissors`) : longueur (dixième), note, photo facultative (`FilePickerButton`), confirmation ; toast « Chute de 0,4 m enregistrée ».

### 7.6 Grille de vignettes (Lot 3, T43)

- Bascule « Liste / Vignettes » (SegmentedControl compact) au-dessus des résultats de recherche d'article ; le choix est gardé sur l'appareil.
- Grille : **2 colonnes** sur téléphone (360 px), 3 dès 600 px, 4 dès 1024 px ; écart `--space-3`. Vignette carrée, `--radius-lg`, bordure `border` ; dessous : nom (`--text-body`, 2 lignes au plus, coupé avec « … »), prix de base (`--text-lead` gras), pastille « Rupture » si besoin. Toute la carte est la cible (≥ 48 px).
- Les images se chargent **à la demande** (`loading="lazy"`, lien signé court renvoyé par `GET /articles?with_thumbnails=true`) ; pendant le chargement : `Skeleton` carré.
- Sans photo, ou lien expiré / en échec : **initiales** de l'article (2 lettres, `--text-title-sm`, `primary` sur `primary-soft`) — jamais une image cassée.

### 7.7 Import Excel (Lot 3, T44–T45)

Parcours en 4 étapes sur un seul écran (`features/imports/`), indicateur « Étape 2 sur 4 » en `text-muted` :

1. **Choisir le modèle** : `ListCard` par modèle (Articles, Stock de départ, Clients, Créances en cours, Fournisseurs — 5 modèles ; le comptable n'en voit que 3) ; bouton `secondary` « Télécharger le modèle » (`Download`).
2. **Déposer le fichier** : `FilePickerButton` (`.xlsx`, `.csv`) ; fichier refusé : message `danger-text` lisible (« Ce fichier ne se lit pas : enregistrez-le en .xlsx »).
3. **Aperçu** (aucune écriture) :

```
┌──────────────────────────────────┐
│ ← Import : Articles  Étape 3 / 4 │
├──────────────────────────────────┤
│ ✓ 48 lignes prêtes               │  success-soft / success-text
│ ⚠ 2 doublons ignorés             │  warning-soft / warning-text
│ ✕ 3 lignes en erreur             │  danger-soft / danger-text
│ 3 articles nouveaux seront créés │  text-muted
│ Erreurs                          │
│ ✕ Ligne 14 : le prix est vide    │  ListCard, danger-text + XCircle
│ ✕ Ligne 22 : la quantité « 2,55 »│
│   n'a pas le bon format          │
│ ✕ Ligne 31 : le lieu « Dépôt »   │
│   n'existe pas                   │
│      ⌄ Voir les 48 lignes prêtes │  Disclosure
├──────────────────────────────────┤
│ [ ✓ Importer les lignes valides ]│  primary lg
└──────────────────────────────────┘
```

   - Message d'erreur toujours de la forme « Ligne N : <problème en mots simples> » (jamais un nom de colonne technique ni un code) ; la colonne apparaît entre parenthèses si utile (« Ligne 14 : le prix est vide (colonne Prix de base) »).
   - Aucune ligne valide : bouton désactivé avec la raison (« Aucune ligne à importer : corrigez le fichier »).
4. **Rapport** : numéro `IMP-000001`, lignes importées, ignorées, éléments créés ; bouton `secondary` « Télécharger les erreurs » (`errors.xlsx`).

- **Lots** (T45) : liste `ListCard` (numéro, modèle, date, lignes importées, pastille « Importé » `success` ou « Annulé » `danger`). « Annuler l'import » (bouton `danger`, propriétaire seulement, dans les 7 jours) ouvre un `ConfirmDialog` qui dit l'effet (« Les éléments seront archivés, rien n'est effacé ») ; refus : liste des opérations qui bloquent (« Vente V-000003 »), délai dépassé : « Annulation possible jusqu'au 17/11 ».

### 7.8 Tissus et couleurs — Textile (décision du 2026-11-15)

Un tissu a ses **couleurs** ; le stock est tenu **par couleur** : chaque couleur est un article « Tissu — Couleur » (« Djampar — Rouge ») qui partage prix, longueur du rouleau et seuil. Adresses dans la section Stock : `?article=nouveau-tissu` (création), `?tissu={nom}` (page du tissu).

```
┌──────────────────────────────────┐
│ Nouveau tissu                    │
│ Nom du tissu                     │
│ [ Djampar                     ]  │  TextField
│ Couleurs                         │
│ [ rouge, bleu, vert   ] [＋ Ajouter] │  TextField + Button secondary (Entrée ajoute)
│ [✕ Rouge] [✕ Bleu] [✕ Vert]      │  Button secondary (icône X), « Retirer Rouge »
│ 3 articles seront créés : …      │  text-muted
│ Au mètre seulement        [ ○ ]  │  Switch : masque longueur et prix du rouleau
│ Longueur du rouleau  [ 30    m ] │
│ Prix au mètre / Minimum au mètre │  CreatePriceFields (propriétaire seul)
│ Prix au rouleau / Minimum au rouleau │
│ Seuil d'alerte (facultatif) [ m] │
│ [        ⊕ Créer le tissu      ] │  primary lg
└──────────────────────────────────┘
```

- **Saisie rapide** : virgule, point-virgule ou retour séparent les couleurs ; première lettre en capitale ; doublons ignorés (casse comprise) ; une couleur déjà en boutique n'est pas reproposée à l'ajout. Erreurs au premier appui : « Indiquez le nom du tissu », « Ajoutez au moins une couleur », « Indiquez la longueur d'un rouleau (ou « Au mètre seulement ») ».
- **Page du tissu** : titre = nom du tissu ; `ListCard` « Couleurs de Djampar » (une ligne par couleur, ouvre la fiche) ; section « Ajouter une couleur » (même saisie, bouton `secondary` « Ajouter à Djampar ») ; carte « Modifier le tissu » — « S'applique à toutes les couleurs de Djampar », mêmes champs que la création, toast « Djampar enregistré pour ses 3 couleurs ». Le comptable crée et modifie sans les prix.
- **Liste des articles** (propriétaire, comptable) : « Nouveau tissu » en `primary`, « Nouvel article » passe en `secondary` ; un bloc par tissu — titre `--text-title-sm` « Djampar · 3 couleurs », bouton `ghost` « Voir le tissu Djampar », `ListCard` de ses couleurs — puis « Autres articles ».
- **Stock du gérant** : même regroupement (un bloc par tissu, `ListCard` « Stock du tissu Djampar ») ; la quantité de la ligne s'écrit **« 7 rouleaux + 12 m »** (`rolls`, `meters_rest`), « 2 rouleaux » sans rouleau entamé ; le détail garde les mètres par lieu.
- **Employé** : aucune entrée Stock (menu servi), aucun chiffre à la vente (§ 6.4).

## 8. Accessibilité (critères bloquants)

- Contraste : ≥ 7:1 pour le texte principal et ≥ 4,5:1 pour tout autre texte (vérifié au § 2.1) ; ≥ 3:1 pour les contours de contrôle.
- Taille de toucher : ≥ 48 × 48 px, avec au moins 8 px entre deux cibles.
- Le focus clavier est toujours visible (`--focus-ring`), car le propriétaire travaille aussi sur ordinateur.
- Chaque champ a un `<label>` relié ; les erreurs sont annoncées (`aria-live="polite"`).
- Zoom à 200 % sans perte de contenu ; aucune taille fixée en `px` sur le texte de base (utiliser `rem`, base 16 px).
- `axe-core` dans les tests E2E : aucune violation de niveau « serious » ou « critical ».

## 9. Implémentation (contrat pour `@frontend`)

### 9.1 Fichier de tokens — `frontend/src/shared/ui/tokens.css` (Tailwind v4)

```css
@import "tailwindcss";

@theme {
  --color-*: initial;               /* retire la palette Tailwind par défaut */
  --text-*: initial;                /* retire text-xs, text-sm… : 16 px minimum (§ 3.2) */
  --color-bg: #F6F7F9;
  --color-surface: #FFFFFF;
  --color-text: #1A2230;
  --color-text-muted: #4A5568;
  --color-border: #D5DAE1;
  --color-border-strong: #8A94A6;
  --color-primary: #0B5D7A;
  --color-primary-hover: #084A62;
  --color-primary-soft: #E3F1F6;
  --color-on-primary: #FFFFFF;
  --color-success: #1E7A3C;
  --color-success-text: #17602F;
  --color-success-soft: #E4F4E9;
  --color-warning-text: #8A3B00;
  --color-warning-soft: #FFF1DB;
  --color-warning-dot: #F59E0B;
  --color-danger: #B42318;
  --color-danger-text: #9A1C13;
  --color-danger-soft: #FDE8E6;
  --color-credit: #5B3FA6;
  --color-credit-text: #4C3391;
  --color-credit-soft: #EFEAFB;

  --font-sans: system-ui, Roboto, "Segoe UI", "Helvetica Neue", Arial, sans-serif;
  --font-mono: ui-monospace, "Roboto Mono", Consolas, monospace;

  --text-body: 1rem;        --text-body--line-height: 1.5rem;
  --text-label: 1rem;       --text-label--line-height: 1.5rem;
  --text-lead: 1.125rem;    --text-lead--line-height: 1.75rem;
  --text-title-sm: 1.25rem; --text-title-sm--line-height: 1.75rem;
  --text-title: 1.5rem;     --text-title--line-height: 2rem;
  --text-amount: 1.75rem;   --text-amount--line-height: 2.25rem;
  --text-kpi: 2.5rem;       --text-kpi--line-height: 3rem;

  --spacing: 4px;           /* p-1 = 4 px, p-2 = 8 px, p-4 = 16 px, p-6 = 24 px… */

  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 14px;

  --shadow-card: 0 1px 2px rgb(26 34 48 / 0.08);
  --shadow-sheet: 0 -4px 16px rgb(26 34 48 / 0.12);
}

:root {
  --control-md: 3rem;
  --control-lg: 3.5rem;
  --duration-fast: 120ms;
  --logo-sm: 2rem;             /* logo de la barre du haut (§ 6.7) */
  --logo-md: 4rem;             /* aperçu dans les réglages */
  --logo-lg: 8rem;             /* filigrane */
  --opacity-watermark: 0.12;   /* filigrane visible, plafond 0,12 (contraste § 6.7) */
}
@media (prefers-reduced-motion: reduce) {
  :root { --duration-fast: 0ms; }
}
```

**Équivalence espacements** : comme `--spacing` vaut 4 px, les classes Tailwind correspondent aux tokens de la grille : `space-1` → `1`, `space-2` → `2`, `space-3` → `3`, `space-4` → `4`, `space-5` → `6`, `space-6` → `8`, `space-7` → `12`. Les autres multiples ne sont pas utilisés.

### 9.2 Règles vérifiées en CI

1. **Pas de valeur en dur** : ESLint interdit les classes Tailwind à valeur arbitraire (`bg-[#…]`, `p-[13px]`, `text-[15px]`), ainsi que les `style={{ color… }}`. Les couleurs par défaut de Tailwind sont retirées (`--color-*: initial`), si bien qu'une classe comme `bg-blue-500` ne produit rien.
2. **Taille de texte** : aucune classe `text-xs` ni `text-sm` (retirées par `--text-*: initial`) ; le minimum est `text-body`.
3. **Composants** : les écrans assemblent des composants de `shared/ui/` ; un `<button>` ou un `<input>` brut dans `features/` est refusé par le lint.
4. **Poids** : `size-limit` fait échouer la CI au-delà de 3 Mo pour la première ouverture (objectif < 2 Mo).
5. **Vitrine** : une page `/_ui` (développement uniquement, exclue du build de production) affiche chaque composant et chacun de ses états ; elle sert de référence visuelle pour la QA.

### 9.3 Identité par application — Textile (décision du 2026-12-12)

Les trois applications (motos, prêt-à-porter, textile) partagent composants et règles ; seul le **thème** change, via `:root[data-app-profile="…"]` dans `tokens.css`. Les tokens neutres et les rayons lisent une variable de profil (`var(--app-profile-bg, #F6F7F9)`), avec la valeur Motos par défaut. Référence visuelle : fichier Figma « Gestion de boutique — Textile », collection « Thème », mode « Textile ». Pages « Composants » et « Écrans — Textile ».

| Token | Motos / Prêt-à-porter | Textile | Contraste Textile |
| --- | --- | --- | --- |
| `--color-bg` | `#F6F7F9` | `#F7F3F0` (lin chaud) | texte 15,6:1 |
| `--color-text` | `#1A2230` | `#1F1A17` | 15,6:1 sur `bg` |
| `--color-text-muted` | `#4A5568` | `#5C534E` | 6,8:1 sur `bg`, 6,3:1 sur `primary-soft` |
| `--color-border` | `#D5DAE1` | `#E8DED8` | séparateur seul (décor) |
| `--color-border-strong` | `#8A94A6` | `#8E7F76` | 3,9:1 sur `surface`, 3,3:1 sur `primary-soft` (≥ 3:1, WCAG 1.4.11) |
| `--radius-sm` / `-md` / `-lg` | 6 / 10 / 14 px | 10 / 14 / 20 px | — |

- `--color-primary` Textile reste `#A34A2D` (blanc dessus 5,9:1). Les couleurs d'état (`success`, `warning`, `danger`, `credit`) sont **communes** aux trois applications : un statut se lit pareil partout.
- Police : la pile système (`system-ui, Roboto…`) ; Figma dessine en Roboto, la police des téléphones Android.
- Écarts assumés avec les maquettes Textile de décembre 2026 (les règles P2/P7 l'emportent) : un choix actif est `primary-soft` + bordure 2 px + `Check` (pas un aplat plein seul) ; la barre du bas marque l'onglet actif par un trait de 3 px ; pas de rangée de pastilles qui défile, mais « Aujourd'hui ▾ » + « Filtres » (§ 6.3) ; texte ≥ 16 px partout ; l'employé voit la pastille de stock, pas les mètres (§ 6.4) ; indicatif téléphonique **+237** (Cameroun).
- **Nouvelle vente Textile** (§ 7.5) : le total de la ligne s'affiche dans un bandeau `primary-soft` qui montre le calcul (« 3 m × 1 500 FCFA » à gauche, « 4 500 FCFA » en `primary` gras à droite). Les autres profils gardent la ligne « Ligne … ».
- **Carte de ligne Textile** (maquette Figma « 04 Nouvelle vente », 2026-12-12) : au mètre, **Longueur** et **Prix au mètre** sont côte à côte (deux colonnes, `gap` 16 px ; aide courte « Au dixième, ex. 2,5 ») ; « Retirer » est un `IconButton` ✕ (48 px, `primary-soft`, nom « Retirer <article> ») dans le coin haut droit de la carte. Exception à P5 limitée à ce geste universel : le nom complet reste porté (`aria-label` + `title`). Motos et Prêt-à-porter gardent le bouton « Retirer <article> » en bas de carte.

## 10. Impression des reçus

L'impression suit sa propre petite échelle, indépendante de l'écran. Elle est pilotée par le profil d'impression de la boutique (`specs.md` § 9.1).

| Élément | 58 mm (`thermal-58`) | 80 mm (`thermal-80`) | A5 / A4 |
| --- | --- | --- | --- |
| Largeur imprimable | 48 mm | 72 mm | page standard, marges de 12 mm |
| Texte courant | 10 pt | 11 pt | 11 pt |
| Nom de la boutique | 13 pt, gras | 15 pt, gras | 18 pt, gras |
| Total | 14 pt, gras | 16 pt, gras | 16 pt, gras |
| Couleur | noir pur, aucun gris (les thermiques impriment mal le gris) | idem | noir |
| Logo | facultatif (« Logo sur le reçu »), en tête, centré, niveaux de gris, largeur ≤ 60 %, hauteur ≤ 20 mm | idem | ≤ 40 mm |

Logo (§ 6.7) : sur le reçu imprimé, l'image du lien signé du reçu ; dans le PDF partagé, la même image ré-encodée en JPEG sur fond blanc et embarquée. Lien expiré ou image illisible : **le nom seul** (aucune image cassée, aucun message).

Séparateurs en tirets ; mentions « Vente à crédit », « Duplicata », « Annulé » en capitales et encadrées. Le reçu n'affiche jamais un coût ni une marge (UC-VEN-04).
