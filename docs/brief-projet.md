# Brief projet — Gestion de boutique

## Résumé

Application web installable (PWA) pour gérer une boutique depuis un téléphone : catalogue,
stock, achats, ventes, dépenses, créances, tableaux de bord et synchronisation différée.
Le frontend est décliné en trois applications spécialisées à partir d'un même socle.

## Applications

| Application | URL Vercel | Profil |
| --- | --- | --- |
| Motos et camions | https://gestion-de-boutique-motos.vercel.app/ | `motos` |
| Prêt-à-porter | https://gestion-de-boutique-apparel.vercel.app/ | `apparel` |
| Textile | https://gestion-de-boutique-textile.vercel.app/ | `textile` |

Les trois applications utilisent le même backend et la même base de production. Le profil
change les champs, le vocabulaire, les couleurs, le logo et les écrans spécifiques au métier.

## Architecture technique

- Frontend : React 18, TypeScript, Vite, PWA, service worker et IndexedDB/Dexie.
- Backend : FastAPI/Python, architecture par cas d'utilisation, API REST `/api/v1`.
- Données : PostgreSQL.
- Fichiers : Silo, compatible S3.
- Reverse proxy : Caddy.
- Production backend : stack Portainer `boutique-prod`.
- Frontend : trois projets Vercel, avec `VITE_API_BASE=/api`.

## Fonctionnalités livrées

- Authentification par téléphone et code secret.
- Gestion des rôles : administrateur plateforme, gérant, vendeur et comptable.
- Trois profils métier : motos, prêt-à-porter et textile.
- PWA installable avec icônes et manifestes propres aux profils.
- Thèmes et couleurs adaptés à chaque application.
- Logo et identité visuelle prévus pour l'affichage dans l'application.
- Mode hors connexion avec file locale et synchronisation quand le réseau revient.
- Bouton de synchronisation et actualisation des assets/service worker.
- Tests Playwright en profil smartphone iPhone 13 : les trois pages, manifestes et service workers
  sont opérationnels.

## Déploiement actuel

La stack Portainer `boutique-prod` contient notamment :

- `boutique-prod-api-1` : API, healthy ;
- `boutique-prod-postgres-1` : base de données, healthy ;
- `boutique-prod-caddy-1` : proxy web ;
- `boutique-prod-silo-1` : stockage privé ;
- `boutique-prod-backup-1` : sauvegardes ;
- `boutique-prod-silo-init-1` : initialisation terminée avec succès.

## Points d'attention

- Les codes des comptes de démonstration doivent être changés à la première connexion.
- Le fichier local des comptes ne doit pas être envoyé dans Git ni partagé publiquement.
- Toute modification backend nécessite un rebuild/redeploy de la stack Portainer.
- Toute modification frontend nécessite un nouveau build du profil concerné puis un déploiement Vercel.
- Les tests de parcours métier complet nécessitent une session authentifiée.

## Prochaines étapes recommandées

1. Tester la connexion avec chaque rôle sur les trois URLs.
2. Vérifier la synchronisation hors ligne sur un vrai smartphone Android.
3. Remplacer les identifiants de démonstration par des comptes nominatifs.
4. Configurer un domaine personnalisé HTTPS.
5. Mettre en place une procédure de rotation des mots de passe et de sauvegarde des credentials.
