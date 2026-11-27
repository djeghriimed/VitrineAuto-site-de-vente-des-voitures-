# Vitrine Auto · site de vente de voitures

Site complet de vente de voitures **neuves et d'occasion** pour un garage fictif en France : catalogue filtrable, fiches détaillées, demandes d'essai, espace client et espace d'administration.

Frontend **Angular** + API REST en **PHP** sans framework, base **SQLite** créée automatiquement. Le projet se lance en deux commandes, sans configuration, et le site fonctionne même sans le backend grâce à un mode démo.

![Page d'accueil](frontend/captures/accueil.png)

| Fiche véhicule | Tableau de bord admin | Mobile |
|---|---|---|
| ![Fiche véhicule](frontend/captures/fiche.png) | ![Tableau de bord](frontend/captures/admin-dashboard.png) | ![Accueil mobile](frontend/captures/m-accueil.png) |

## Fonctionnalités

**Côté visiteur et client**

- Accueil avec recherche rapide, derniers arrivages et marques.
- Catalogue avec filtres (neuf/occasion, marque, prix, kilométrage, énergie, boîte, année, carrosserie, recherche texte), tri et pagination. Les filtres sont dans l'URL, donc partageables.
- Fiche véhicule : galerie, caractéristiques, vignette Crit'Air, simulateur de mensualité, véhicules similaires, partage.
- Formulaire de contact : demande d'essai, renseignement, reprise, financement (validation du téléphone français, consentement RGPD, anti-spam).
- Compte client : inscription, connexion, favoris, suivi de ses demandes, suppression du compte.

**Côté administrateur**

- Tableau de bord : stock, demandes à traiter, valeur du stock.
- Gestion des annonces : ajout, modification, suppression, statuts (disponible, réservé, vendu, brouillon), envoi de photos.
- Pré-remplissage d'une annonce à partir du numéro VIN et suggestion de modèles (API externe NHTSA vPIC).
- Gestion des demandes reçues (nouvelle, en cours, traitée).

**Sécurité** : mots de passe hachés, jeton Bearer dont seule l'empreinte est stockée, rôles admin/client, limitation des tentatives de connexion, requêtes SQL préparées, contrôle du type des fichiers envoyés.

## Technologies

| Partie | Technologies |
|---|---|
| Frontend | Angular 22 (composants autonomes, signals), TypeScript, HTML, CSS, RxJS |
| Backend | PHP 8.1+ sans framework ni Composer, PDO, routeur maison, API REST JSON |
| Base de données | SQLite par défaut (aucune installation), schéma MySQL/MariaDB fourni pour l'hébergement |
| API externes | NHTSA vPIC (décodage VIN, modèles), Géoplateforme IGN (adresses françaises) |
| Tests | Vitest (frontend), tests de bout en bout de l'API en PHP (backend) |
| Intégration continue | GitHub Actions (`.github/workflows/`) |

## Lancer le projet

Prérequis : **PHP 8.1 ou plus** et **Node.js 22.22 ou plus** (exigé par Angular 22).

```bash
# Terminal 1 : l'API PHP (http://localhost:8000)
cd backend
php -S localhost:8000 -t public public/index.php

# Terminal 2 : le site Angular (http://localhost:4200)
cd frontend
npm install
npm start
```

Ouvrir **http://localhost:4200**. Au premier appel, la base SQLite se crée toute seule avec 14 véhicules, une demande d'exemple et les comptes de démonstration. Aucun fichier `.env` n'est nécessaire.

Sous Windows, si PHP signale une extension manquante, activer `extension=pdo_sqlite`, `extension=mbstring` et `extension=fileinfo` dans `php.ini` (retirer le `;` en début de ligne).

### Mode démo sans backend

Si l'API PHP ne répond pas (par exemple si seul le frontend est lancé), le site passe automatiquement en **mode démo** : stock d'exemple, connexion avec les mêmes comptes, et modifications gardées dans le navigateur. Un bandeau l'indique en bas de page.

### Comptes de démonstration

| Rôle | E-mail | Mot de passe | Accès |
|---|---|---|---|
| Administrateur | `admin@demo.fr` | `admin123` | http://localhost:4200/admin |
| Client | `client@demo.fr` | `client123` | http://localhost:4200/compte |

Ces comptes servent uniquement à la démonstration. Avant une vraie mise en ligne, changez-les dans `backend/.env` (voir `backend/.env.example`).

## Tests

```bash
cd backend && php tests/api_test.php     # 41 scénarios sur une base temporaire
cd frontend && npm test                  # tests unitaires Vitest
cd frontend && npm run build             # build de production
```

Les deux suites tournent aussi sur GitHub Actions à chaque push.

## Structure du dossier

```
.
├── backend/                API REST en PHP
│   ├── public/index.php    point d'entrée unique (+ .htaccess pour Apache)
│   ├── src/                routeur, véhicules, contact, authentification, favoris, photos, API externes
│   ├── database/           schémas SQLite et MySQL
│   ├── scripts/seed.php    réinitialisation des données d'exemple (--reset)
│   └── tests/              tests de bout en bout de l'API
├── frontend/               application Angular
│   ├── src/app/core/       services (véhicules, authentification, favoris, demandes, admin), modèle, mode démo
│   ├── src/app/pages/      accueil, catalogue, fiche, contact, compte client, administration
│   ├── src/app/shared/     carte véhicule, illustration SVG
│   └── captures/           captures d'écran
├── maquette/               maquette HTML/CSS d'origine (charte graphique)
├── images/                 logos de marques (sources et licences dans SOURCES.md)
├── contenus/               textes d'exemple
└── .github/workflows/      intégration continue (tests backend et frontend)
```

La documentation détaillée de l'API (toutes les routes, paramètres et réponses) est dans [`backend/README.md`](backend/README.md), celle du frontend dans [`frontend/README.md`](frontend/README.md).

## Mise en production

- **Frontend** : `npm run build` produit des fichiers statiques dans `frontend/dist/frontend/browser/`.
- **Backend** : faire pointer le domaine (ou `/api`) sur `backend/public/` (Apache + `.htaccess` fourni), passer en MySQL et en `APP_ENV=prod` dans `backend/.env`, et changer les comptes. Détails dans `backend/README.md`.

## Crédits et avertissement

Projet de **portfolio, non commercial**. Le garage « Vitrine Auto », son adresse, son téléphone, les annonces, les avis clients et les personnes des données d'exemple sont **fictifs**.

Les noms et logos de marques automobiles sont des **marques déposées appartenant à leurs propriétaires respectifs**. Ils servent uniquement à identifier les véhicules présentés ; ce projet n'est ni affilié, ni sponsorisé, ni approuvé par ces constructeurs. Les fichiers SVG des logos viennent de [Simple Icons](https://simpleicons.org) (CC0 1.0).

Les photos de véhicules viennent de Wikimedia Commons, sous licence [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.fr), et ont été recadrées. Auteur et lien de chaque photo : [`CREDITS.md`](CREDITS.md), et sur le site, page **Mentions légales et crédits** (`/mentions-legales`).

Un titulaire de droits qui souhaite le retrait d'un contenu peut ouvrir une *issue* : il sera retiré rapidement.

*Ces informations ne constituent pas un avis juridique.*
