---
title: "Interface Textile v2 — Technical Specification"
status: approved
created: 2026-12-12
prd: docs/parcours/
tags: [frontend, backend, textile, v2, additive]
---

# Interface Textile v2 — Spécification technique

## 1. Vue d'ensemble

Construire une **nouvelle interface Textile (v2)** qui implémente les 7 parcours validés avec le
client (`docs/parcours/*.md`) et les maquettes Figma `2xutM8bYzuZth76XGofYq5`, **à côté** de
l'interface actuelle, sans la modifier. Le client a validé la v2 le 2026-12-14 et **garde les deux
interfaces** (v1 par défaut, v2 à `/v2/s/:shopId`) ; on l'étend aux profils Motos et Prêt-à-porter
de la même façon, sans remplacer leur v1 (décision 3, § 11).

Le serveur n'est modifié **que par ajouts** : nouveaux champs facultatifs, nouvelles routes,
nouvelles migrations. Aucune route ni règle existante ne change de comportement.

Source des besoins (« PRD ») : `docs/parcours/nouvelle-vente.md`, `ventes.md`, `stock.md`,
`creances.md`, `tableau-de-bord.md`, `accueil.md`, `plus.md`. Écrans non redessinés : comportement
actuel, style Textile (mémoire « garder l'existant »).

## 2. Contexte système

```mermaid
graph TB
    Owner["Gérant"] --> V2
    Seller["Vendeur"] --> V2
    Owner --> V1
    Seller --> V1
    subgraph Front["frontend (React 18 + Vite, build textile)"]
        V1["Interface actuelle<br/>/s/:shopId/*"]
        V2["✨ Interface v2<br/>/v2/s/:shopId/*<br/>src/v2/"]
        Core["core/ : session, client API,<br/>services, profil, hors-ligne"]
        UI["shared/ui : composants + tokens"]
        V1 --> Core
        V2 --> Core
        V1 --> UI
        V2 --> UI
    end
    Core -->|HTTP JSON| API["backend FastAPI<br/>routes existantes + ✨ ajouts"]
    API --> DB[(PostgreSQL<br/>Alembic 0023+)]
```

- La v2 **réutilise** la session, le client API (`core/api/client.ts`, types générés
  `schema.gen.ts`), les services, la file hors-ligne et les composants `shared/ui`.
- Elle a sa **propre coquille** (en-tête sans cloche, barre du bas Accueil · Ventes · Stock ·
  Créances · Plus) et ses propres écrans dans `frontend/src/v2/`.
- Entrée : adresse `/v2/s/:shopId` (build `textile` uniquement). Aucun lien depuis la v1 tant que
  le client n'a pas validé.

## 3. Exigences techniques (traçabilité)

| # | Parcours | Exigence technique | Serveur |
|---|---|---|---|
| T1 | Nouvelle vente | Un écran, recherche d'article en fenêtre en direct, cartes repliables (nouvelle carte en haut), validation auto de la carte ouverte complète | existant (`POST /sales`) |
| T2 | Nouvelle vente | Paiement : Espèces / Mobile Money / Crédit ; numéro facultatif. Orange Money, MTN et Mobile Money forment la **famille Mobile Money** (filtres, totaux) ; chaque vente garde et affiche son mode réel | ✨ famille de mode |
| T3 | Nouvelle vente | Prix saisi en **total de ligne** | ✨ `line_total` facultatif |
| T4 | Nouvelle vente | Client créé avec la vente ; crédit avec acompte seul | existant |
| T5 | Ventes | Liste par jour ; vendeur : ses ventes ; gérant : tout ; Vendu / Encaissé | existant (`GET /sales`) |
| T6 | Ventes | Le vendeur **marque** une vente annulée : stock et créance inchangés, mais la vente **compte comme annulée** (hors Vendu / Encaissé) ; le gérant la voit | ✨ signalement d'annulation |
| T7 | Stock | Liste unique, « À surveiller » en haut, vendeur sans coûts ni filtre | existant |
| T8 | Stock | Arrivage : fournisseur, **prix du lot (total)**, coûts répartis, payé / crédit + acompte | ✨ `line_total`, `payments[]` à la création |
| T9 | Stock | Inventaire : tous les articles, quantités modifiables, confirmation ancien → nouveau | ✨ inventaire **non aveugle** |
| T10 | Stock | Nouvel article, pastille facultative, longueur de rouleau par tissu | existant |
| T11 | Créances | Vendeur : formulaire de versement (client, montant, mode, note « Commande ») | ✨ versement réparti + note |
| T12 | Créances | Versement imputé au **plus ancien** crédit, débordement sur les suivants | ✨ |
| T13 | Créances | Gérant : liste, fiche (qui a encaissé, quelle commande), « Ajouter une dette » | existant (`POST /receivables`) |
| T14 | Tableau de bord | Vendu, Encaissé, Marge, 7 jours, À regarder, dépenses notées | existant + ✨ blocs |
| T15 | Tableau de bord | Ventes par vendeur, ventes annulées, tissus les plus vendus | ✨ |
| T16 | Tableau de bord | Dépense : montant, date, notes, **sans catégorie** | ✨ catégorie par défaut |
| T17 | Accueil | Vendeur / gérant, pas de notifications | existant |
| T18 | Plus | Arrivages et fournisseurs, **payer un fournisseur** (au plus ancien arrivage) | ✨ paiement fournisseur + solde |
| T19 | Plus | Vendeurs : créer (code provisoire 6 chiffres), nouveau code, retirer | existant (`/members`) |
| T20 | Plus | Clients, Journal, Import masqués (code conservé) | — |

## 4. Composants et architecture (frontend)

```mermaid
graph LR
    Routes["app/routes.tsx<br/>+ route /v2/s/:shopId"] --> Shell["v2/shell/V2Shell<br/>en-tête + barre du bas"]
    Shell --> Home["v2/home"]
    Shell --> Sale["v2/sale"]
    Shell --> Sales["v2/sales"]
    Shell --> Stock["v2/stock<br/>(liste, arrivage, inventaire, article)"]
    Shell --> Credit["v2/credit"]
    Shell --> Dash["v2/dashboard"]
    Shell --> More["v2/more<br/>(fournisseurs, dépenses, réglages)"]
    Sale & Sales & Stock & Credit & Dash & More & Home --> Api["v2/api/*<br/>appels typés + hooks"]
    Sale & Stock & Credit --> Kit["v2/ui<br/>composants Figma manquants"]
    Kit --> Shared["shared/ui"]
    Api --> Client["core/api/client.ts"]
```

- **Un dossier par écran**, fichiers < 200 lignes (règle du projet, `npm run check:length`).
- **`v2/ui`** : seulement les composants Figma absents de `shared/ui` (carte d'article
  repliable, fenêtre de recherche, puces de paiement, ligne de stock avec pastille, KPI…).
  Les composants existants sont réutilisés tels quels.
- **`v2/api`** : une fonction par appel serveur, types issus de `schema.gen.ts` (`npm run gen:api`
  après chaque ajout serveur), erreurs remontées (pas d'avalement silencieux).
- Les écrans non redessinés (Connexion, changement de code, choix de boutique) restent ceux de
  la v1.

### État de la Nouvelle vente

```mermaid
stateDiagram-v2
    [*] --> Vide
    Vide --> CarteOuverte: choisir un article (fenêtre)
    CarteOuverte --> Lignes: Valider l'article
    Lignes --> CarteOuverte: toucher une ligne / Ajouter un article
    CarteOuverte --> Lignes: ✕ (retirer)
    Lignes --> Paiement: choisir le mode
    CarteOuverte --> Envoi: Valider la vente (carte complète validée d'office)
    Paiement --> Envoi: Valider la vente
    Envoi --> Confirmation: 201
    Envoi --> Paiement: erreur (message clair)
    Confirmation --> [*]
```

Brouillon gardé localement (mécanisme `draft.ts` existant) pour ne rien perdre en cas de coupure.

## 5. Modèle de données (ajouts)

```mermaid
erDiagram
    SALE ||--o| SALE_CANCEL_FLAG : "signalée par"
    SALE_LINE {
        int line_total "✨ saisi tel quel si fourni"
    }
    SALE_CANCEL_FLAG {
        uuid sale_id
        uuid flagged_by
        datetime flagged_at
        string reason "facultatif"
    }
    PURCHASE ||--o{ SUPPLIER_PAYMENT_ALLOCATION : "soldé par"
    SUPPLIER_PAYMENT ||--o{ SUPPLIER_PAYMENT_ALLOCATION : "réparti en"
    SUPPLIER_PAYMENT {
        uuid supplier_id
        int amount
        uuid mode_id
        string note
    }
    CUSTOMER_PAYMENT ||--o{ INSTALLMENT : "réparti en"
    CUSTOMER_PAYMENT {
        uuid customer_id
        int amount
        uuid mode_id
        string order_note "✨ « Commande »"
        uuid collected_by
    }
```

Migrations `0023_*` et suivantes, une par sujet, réversibles :
1. `sale_lines.line_total_entered` (booléen) — le total saisi est conservé exactement ; le prix
   unitaire stocké est dérivé pour l'affichage.
2. `sale_cancel_flags` (une ligne par vente signalée).
3. `payment_modes.family` (`cash | mobile_money | other`, rempli pour les modes existants :
   Orange Money et MTN → `mobile_money`) ; mode « Mobile Money » ajouté aux boutiques Textile.
   Aucun mode n'est masqué ni converti ; filtres et totaux regroupent par famille.
4. Catégorie de dépense « Divers » par boutique, utilisée par défaut quand aucune n'est donnée.
5. `supplier_payments` + `supplier_payment_allocations`.
6. `customer_payments` (regroupe les versements créés par un versement réparti).

## 6. API (ajouts)

| Méthode | Route | Rôle | Effet |
|---|---|---|---|
| `POST` | `/sales` (champ ✨ `lines[].line_total`) | vendeur, gérant | total de ligne exact |
| `POST` | `/sales/{id}/cancel-flag` | vendeur (ses ventes), gérant | marque « Annulée » : **ni stock ni créance touchés**, vente exclue de Vendu / Encaissé |
| `GET` | `/sales?payment_family=mobile_money` | vendeur, gérant | filtre par famille de mode |
| `GET` | `/sales?flagged=true` | gérant | ventes signalées |
| `POST` | `/purchases` (✨ `lines[].line_total`, `payments[]`) | gérant | prix du lot + acompte en une fois |
| `GET` | `/suppliers` (✨ `balance`) | gérant | reste dû par fournisseur |
| `POST` | `/suppliers/{id}/payments` | gérant | réparti du plus ancien arrivage non soldé au plus récent |
| `POST` | `/inventories/{id}/preview` | gérant | renvoie ancien → nouveau avant validation |
| `POST` | `/customers/{id}/payments` | vendeur, gérant | réparti sur les crédits du plus ancien au plus récent ; `order_note` |
| `POST` | `/expenses` (`category_id` ✨ facultatif) | gérant | « Divers » par défaut |
| `GET` | `/dashboard/sellers` | gérant | ventes et montant par vendeur |
| `GET` | `/dashboard/top-fabrics` | gérant | tissus les plus vendus (ordinateur) |
| `GET` | `/dashboard` (✨ bloc `cancel_flags`) | gérant | nombre et montant des ventes signalées |

```mermaid
sequenceDiagram
    participant V as Vendeur (v2)
    participant A as API
    participant R as Créances
    V->>A: POST /customers/{id}/payments {amount 30 000, mode, order_note}
    A->>R: crédits ouverts du client, du plus ancien au plus récent
    R-->>A: crédit A reste 20 000, crédit B reste 50 000
    A->>R: versement 20 000 sur A (soldé), 10 000 sur B
    A-->>V: 201 {allocations: [A 20 000, B 10 000], reste total 40 000}
    Note over A: montant > total dû → 422 (fail-fast), rien n'est enregistré
```

Erreurs : codes métier existants (`shared/errors.py`), 422 explicite, jamais d'échec silencieux.

## 7. Sécurité

- Permissions ajoutées à `role_matrix.py` : `SALE_CANCEL_FLAG` (vendeur, gérant ; le vendeur
  seulement sur **ses** ventes), `SUPPLIER_PAY` (gérant), `INVENTORY_PREVIEW` (gérant).
- Le vendeur ne reçoit **jamais** les coûts ni les marges (filtrage côté serveur, comme
  aujourd'hui) ; la v2 ne masque pas seulement à l'écran.
- `RequireSession` et le changement de code obligatoire s'appliquent aussi à `/v2`.

## 8. Décisions techniques

| Décision | Alternatives | Raison |
|---|---|---|
| v2 dans `frontend/src/v2/`, route `/v2/s/:shopId` dans la même app | nouveau projet Vercel ; drapeau dans les écrans v1 | même session, même client API, aucun risque sur la v1, bascule simple |
| Serveur par ajouts seulement | modifier `cancel`, `installments`, inventaire | la v1 en production continue de marcher |
| `line_total` conservé exactement | dériver `unit_price = total / qté` côté client | 10 000 F pour 3 m donnerait 9 999 F |
| Signalement d'annulation séparé de `cancel` | réutiliser `cancel` | le client veut « marquer seulement », sans toucher au stock |
| Inventaire non aveugle pour la v2 | garder le comptage aveugle | parcours validé : quantités actuelles affichées et modifiables |
| Catégorie « Divers » par défaut | rendre `category_id` nullable | aucune donnée existante ne change de forme |

## 9. Validation

- **Serveur** (pytest, TDD) : un test par ajout — répartition des versements (exact, débordement,
  trop-perçu refusé), paiement fournisseur, `line_total` exact, signalement (vendeur sur la vente
  d'un autre → 403), aperçu d'inventaire, dépense sans catégorie. Toute la suite existante doit
  rester verte (preuve que rien n'a changé).
- **Frontend** (Vitest + Testing Library) : un fichier de test par écran v2, comportements des
  parcours (carte en haut, validation auto, vendeur sans coûts…).
- **E2E** (Playwright, `e2e/`) : vente au comptant, vente à crédit avec acompte, versement,
  arrivage, sur `/v2`.
- **Visuel** : comparaison de chaque écran avec sa maquette Figma (capture à 390 px).
- Commandes : `uv run pytest`, `npm run typecheck && npm run lint && npm test &&
  npm run check:length && npm run check:api`.

## 10. Risques

| Risque | Prob. / impact | Parade |
|---|---|---|
| Un ajout serveur change la v1 par effet de bord | moyen / fort | suite existante complète à chaque tâche ; champs facultatifs uniquement |
| Double interface à maintenir pendant la transition | sûr / moyen | v2 réutilise `core` et `shared/ui` ; v1 gelée (corrections seulement) |
| Hors-ligne : nouvelles routes absentes de la file | moyen / moyen | nouvelles commandes v2 ajoutées à la file existante, testées hors connexion |
| Écart visuel avec Figma | moyen / faible | tokens existants + revue écran par écran |

## 11. Décisions du client (2026-12-12)

1. Une vente **signalée annulée par le vendeur compte comme annulée** : elle sort de Vendu et
   d'Encaissé (et de la marge), apparaît dans « Ventes annulées » ; stock et créance ne bougent pas
   tant que le gérant n'a rien décidé.
2. **Orange Money et MTN ne sont pas masqués** : chaque vente affiche son mode réel ; les filtres
   et totaux « Mobile Money » regroupent Orange Money, MTN et Mobile Money (famille de mode).
3. **Pas de bascule** (2026-12-14) : la v2 Textile est validée mais **ne remplace pas** la v1 ; les
   deux restent accessibles. Même règle pour Prêt-à-porter et Motos.

## 12. Questions ouvertes

- Ce que le gérant fait ensuite d'une vente signalée (annulation complète, retour au stock…) :
  à décider plus tard (`docs/parcours/ventes.md`).
