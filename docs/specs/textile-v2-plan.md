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
| B9 | Tableau de bord : par vendeur, tissus les plus vendus | T15 | fait (514f9e6) |
| B10 | Stock lisible par le vendeur en profil Textile (quantités sans coûts) : lever `OWNER_ONLY_STOCK` pour `STOCK_READ` seulement, décision parcours 2026-12-12 | T7 | fait (b6ffc51) |
| B11 | Téléphone du client facultatif (client créé avec une vente à crédit ou une dette ajoutée) : domaine, résolveur (fusion par téléphone seulement s'il est donné), migration 0028 (`phone` nullable, `released`), réponses `phone: null`, reçus et fiche sans « Appeler » ; import Excel : téléphone toujours obligatoire | T4, T13 | fait (ca14264, 0d429d9, 989bd1a, 7c2014b) |

## Frontend (@frontend), dans `frontend/src/v2/`

| # | Tâche | Parcours | État |
|---|---|---|---|
| F1 | Coquille v2 (route `/v2/s/:shopId`, en-tête, barre du bas, rôles) + composants Figma manquants | tous | fait (25dca6d) |
| F2 | Accueil vendeur / gérant | accueil | fait (d4d4669) |
| F3 | Nouvelle vente | nouvelle-vente | fait (0eb6206) |
| F4 | Ventes + signalement | ventes | fait (`1397814`) |
| F5 | Stock : liste, nouvel article | stock | fait (1ffbd1d) |
| F6 | Stock : arrivage | stock | fait (514f9e6 + e553f72) |
| F7 | Stock : inventaire | stock | fait (6ec745a) |
| F8 | Créances vendeur et gérant | creances | fait (1dae944) |
| F9 | Tableau de bord téléphone + ordinateur, dépenses | tableau-de-bord | fait (4530cf2) |
| F10 | Plus : fournisseurs, dépenses, réglages, vendeurs, compte | plus | fait (3f2909e) |

## Contrôle (@qa)

| # | Tâche | État |
|---|---|---|
| Q1 | E2E `/v2` : vente comptant, crédit + acompte, versement, arrivage | fait (bdfae19, 6825e63 ; 1 défaut restant en test.fail, L3 ; le téléphone facultatif est corrigé par B11) |
| Q2 | Revue visuelle écran par écran contre Figma | fait (8dbba70, 801fd62 ; écarts laissés dans textile-v2-review.md) |

## Prêt-à-porter (après validation de la v2 Textile)

| # | Tâche | Parcours | État |
|---|---|---|---|
| P1 | Page Figma « Écrans — Prêt-à-porter » : Nouvelle vente, Stock, Arrivage en violet | pret-a-porter | fait (Figma `72:4932`) |
| P2 | v2 paramétrable par profil (`textile \| apparel`) : thème, vocabulaire, unité de quantité | pret-a-porter | fait (2838652, ef62c8d, 9c60088, 2a5482a, 92c6eb2, ff7b4fb ; config `src/v2/profile/` ; `npm run dev:apparel` sert la v2 sur `/v2` ; E2E 2c99ada) |
| P3 | Champ « Détail » de ligne (serveur si absent + v2) | pret-a-porter | fait (2c5441a : `lines[].note`, migration 0029 ; 9c60088, 02184b2 : carte, ligne repliée, reçu, fiche) |

## Motos (après validation de la v2 Textile)

| # | Tâche | Parcours | État |
|---|---|---|---|
| M1 | Page Figma « Écrans — Motos » : Nouvelle vente, Stock (+ variante par lieu), Ventes, Déplacements | motos, deplacements | fait (Figma `83:4932`) |
| M2 | v2 paramétrable pour `motos` : thème bleu, une moto par ligne, châssis facultatif, prix libre, stock par lieu | motos | fait (06eedc9, 289bf36, cce189a, 33dd2b2 ; entrée `motos` de `src/v2/profile/v2Profile.ts` ; `npm run dev:motos` sert la v2 sur `/v2`, v1 inchangée ; E2E projet `v2-motos` 1e002b5) |
| M3 | Serveur : châssis facultatif, prix libre sans minimum, lieu de réception d'arrivage au choix | motos | fait (93033ed, 4c68736 ; sans migration). Prix libre : drapeau **explicite** `free_price: true` de `POST /sales` (absent ou `null` = faux) — ni contrôle du minimum ni demande de prix, une `price_request_id` jointe est refusée (400) ; seule la v2 Motos l'envoie, la v1 Motos garde minimum et demandes de prix, Textile et Prêt-à-porter v2 n'envoient rien. Châssis facultatif et unique (409 `DUPLICATE` avec `sale_number`) et `location_id` d'arrivage existaient : vérifiés par `tests/http/sales/test_motos_v2_http.py` ; stock par lieu lu dans la matrice `GET /stock` |
| M4 | Déplacements en deux temps (serveur + écrans gérant et comptable) | deplacements | fait (3fd6014, 8b68679, 0a2406f, ba36e0d, 0f27656, a9f5d01, 0fff0c8 e2e) |

## Après la livraison

| # | Tâche | État |
|---|---|---|
| L1 | Libellés explicites partout (verbe + objet : « Toutes les ventes », « Imprimer le reçu », « Abandonner la vente »…) sur les écrans Textile et Prêt-à-porter, Figma et code. Décision client du 2026-12-14 : ce qui est déjà fait reste tel quel jusqu'à la livraison | à faire |
| L2 | Hors connexion partielle : une réussite d'une autre requête remet l'état « en ligne » et relit encore une fois le bloc en échec (quelques lectures de trop, plus de boucle depuis `a6d286e`). Fonder le retour en ligne sur une vraie reconnexion | à faire |
| L3 | Deux connexions simultanées au même compte : la 2ᵉ reçoit 409 `VERSION_CONFLICT` (« L'élément a été modifié entre-temps »), `backend/app/application/identity/use_cases/login.py:98-100`. Trouvé par l'E2E (`login-concurrency.spec.ts`, en `test.fail`) ; les tests se connectent un par un en attendant | à faire |
| L4 | Mesurer l'usage des fonctionnalités (savoir si une fonction sert vraiment : ex. reçu partagé par message, « Voir le détail de la vente »), sans données personnelles. Décision client du 2026-12-14 : avant d'enrichir le reçu partagé Motos (couleur, châssis), vérifier qu'il est utilisé | à faire |
