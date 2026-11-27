# Backend PHP du site de vente de voitures

API REST en PHP 8.1+ (sans framework, sans dépendance Composer) consommée par le frontend Angular.
Base SQLite par défaut (aucune installation), MySQL/MariaDB prêt pour l'hébergement.

## Démarrer en 30 secondes

Seul prérequis : **PHP 8.1 ou plus** avec les extensions `pdo_sqlite`, `mbstring` et `fileinfo` (actives par défaut sous Linux et macOS ; sous Windows, retirer le `;` devant `extension=pdo_sqlite`, `extension=mbstring` et `extension=fileinfo` dans `php.ini`). Aucune base à installer, aucun Composer, aucun fichier `.env` à créer.

```bash
cd backend
php -S localhost:8000 -t public public/index.php
```

Au premier appel, la base SQLite se crée toute seule avec 14 véhicules, une demande d'exemple et deux comptes démo :

| Rôle | E-mail | Mot de passe |
|---|---|---|
| Administrateur | `admin@demo.fr` | `admin123` |
| Client | `client@demo.fr` | `client123` |

Essayer : http://localhost:8000/api/vehicules?etat=occasion&tri=prix-asc

Puis lancer le frontend Angular (`cd ../frontend && npm install && npm start`) et ouvrir http://localhost:4200.

**Tests** : `php tests/api_test.php` lance un serveur sur une base temporaire et vérifie 41 scénarios (catalogue, filtres, contact, inscription, favoris, droits admin/client, envoi de photos, CORS). Ils tournent aussi sur GitHub Actions à chaque push (`.github/workflows/backend.yml`, PHP 8.1 et 8.3, Linux et Windows).

**Repartir de zéro** : supprimer `data/voitures.sqlite`, ou `php scripts/seed.php --reset`.

Configuration facultative : copier `.env.example` en `.env` (MySQL, CORS, e-mail de notification, comptes).

## Choix par défaut (modifiables)

- **Noms de champs** alignés sur la maquette (`maquette/index.html`) : `energie`, `cv`, `forme`, `garantie`, `critair`…
- **Authentification** par jeton Bearer (en-tête `Authorization: Bearer <token>`), valable 7 jours, deux rôles : `admin` et `client`. Mots de passe hachés (`password_hash`), seule l'empreinte du jeton est stockée, 10 essais ratés par IP et 15 min maximum.
- **Statut des annonces** : `disponible`, `reserve` (visibles), `vendu`, `brouillon` (cachés du public, sauf `vendu` qui reste consultable par lien direct).
- **Photos** : URL libres (ex. `/images/voitures/...` du dossier projet) ou envoi de fichiers JPEG/PNG/WebP (8 Mo max) dans `public/uploads/`.
- **Contact** : anti-spam par champ caché `site_web` + 5 demandes par heure et par IP ; e-mail au garage si `NOTIFY_EMAIL` est défini.

## Routes

Erreurs : JSON `{"erreur": "...", "champs": {"champ": "message"}}` avec 400/401/403/404/422/429.

### Public

| Méthode | Route | Rôle |
|---|---|---|
| GET | `/api/vehicules` | Catalogue paginé → `{data, total, page, par_page, pages}` |
| GET | `/api/vehicules/{id ou slug}` | Fiche véhicule |
| GET | `/api/filtres` | Marques/modèles, énergies, boîtes, formes, Crit'Air avec compteurs, bornes de prix/km/année |
| POST | `/api/contact` | Demande (rattachée au compte si un client est connecté) |
| GET | `/api/externe/adresses?q=` | Autocomplétion d'adresse française (API Géoplateforme IGN) |

Filtres de `/api/vehicules` : `etat`, `marque`, `modele`, `energie`, `boite`, `forme`, `critair` (listes séparées par des virgules acceptées pour `etat`, `energie`, `boite`, `forme`, `critair`), `prix_min`, `prix_max`, `km_max`, `annee_min`, `annee_max`, `q` (texte, insensible aux accents), `mis_en_avant=1`, `tri` (`recent`, `prix-asc`, `prix-desc`, `km-asc`, `annee-desc`), `page`, `par_page` (≤ 100).

Corps de `/api/contact` : `type` (`info`|`essai`|`reprise`|`financement`), `vehicule_id`, `prenom`, `nom`*, `email`*, `telephone` (format français, obligatoire pour un essai), `date_essai` (AAAA-MM-JJ, obligatoire pour un essai), `message` (obligatoire sauf essai), `consentement`* (`true`).

### Authentification

| Méthode | Route | Corps / réponse |
|---|---|---|
| POST | `/api/auth/connexion` | `{email, mot_de_passe}` → `{token, expire_dans, utilisateur:{id, role, prenom, nom, email, telephone}}` |
| POST | `/api/auth/inscription` | `{prenom, nom, email, telephone, mot_de_passe (10 car. min), consentement}` → même réponse (rôle client) |
| POST | `/api/auth/deconnexion` | Invalide le jeton |
| GET | `/api/auth/moi` | Utilisateur connecté |

### Espace client (rôle `client`)

| Méthode | Route | |
|---|---|---|
| PATCH | `/api/client/profil` | `prenom`, `nom`, `telephone`, `mot_de_passe_actuel` + `nouveau_mot_de_passe` |
| DELETE | `/api/client/profil` | Supprime le compte (RGPD) |
| GET | `/api/client/favoris` | Liste des véhicules favoris |
| POST | `/api/client/favoris` | `{vehicule_id}` |
| DELETE | `/api/client/favoris/{vehicule_id}` | |
| GET | `/api/client/demandes` | Mes demandes (`id, type, vehicule_id, vehicule, message, statut, cree_le`…) |

### Espace administrateur (rôle `admin`)

| Méthode | Route | |
|---|---|---|
| GET | `/api/admin/stats` | `vehicules_total, vehicules_neufs, vehicules_occasion, vehicules_reserves, vehicules_vendus, brouillons, demandes_nouvelles, demandes_total, clients_total, valeur_stock` |
| GET | `/api/admin/referentiel` | Valeurs autorisées (énergies, formes, statuts…) pour les formulaires |
| GET | `/api/admin/vehicules` | Toutes les annonces (mêmes filtres + `statut`) |
| GET | `/api/admin/vehicules/{id}` | |
| POST | `/api/admin/vehicules` | Créer (obligatoires : `etat, marque, modele, annee, prix, energie, boite`) |
| PUT/PATCH | `/api/admin/vehicules/{id}` | Modifier (seuls les champs envoyés changent) |
| DELETE | `/api/admin/vehicules/{id}` | Supprime l'annonce et ses photos envoyées |
| POST | `/api/admin/vehicules/{id}/photos` | Multipart, champ `photo` ou `photos[]` → véhicule mis à jour |
| DELETE | `/api/admin/vehicules/{id}/photos/{index}` | |
| GET | `/api/admin/demandes` | `?statut=nouvelle|en_cours|traitee&page=` |
| PATCH | `/api/admin/demandes/{id}` | `{statut, note_interne}` |
| DELETE | `/api/admin/demandes/{id}` | |
| GET | `/api/admin/externe/vin/{vin}` | Pré-remplissage d'une annonce depuis le numéro VIN (API NHTSA vPIC) |
| GET | `/api/admin/externe/modeles?marque=` | Liste des modèles d'une marque (API NHTSA vPIC) |

## API externes utilisées

Gratuites, sans clé, appelées par le serveur avec un cache de 24 h (`data/cache/`) :

- **Géoplateforme IGN** (`data.geopf.fr/geocodage`, successeur de l'API Adresse data.gouv.fr) : adresses et villes françaises.
- **NHTSA vPIC** (`vpic.nhtsa.dot.gov`) : décodage VIN et modèles par marque. Base américaine, donc indicatif pour les véhicules européens.

## Mise en production (hébergement mutualisé Apache + MySQL)

1. Créer la base MySQL, renseigner `DB_DRIVER=mysql` et les accès dans `.env`, mettre `APP_ENV=prod` et `CORS_ORIGINS` sur le domaine du site.
2. Faire pointer le domaine (ou `/api`) sur le dossier `public/` ; le `.htaccess` fourni redirige tout vers `index.php` et transmet l'en-tête `Authorization`.
3. `php scripts/seed.php` une fois (crée les tables MySQL et les comptes ; `--reset` recharge les véhicules d'exemple). Mettre `DEMO_CLIENT=0` et un vrai `ADMIN_PASSWORD` avant.
4. Servir le site en HTTPS.

## Structure

```
public/index.php        point d'entrée (routeur)     src/Vehicules.php  catalogue, filtres, validation
public/.htaccess        réécriture Apache            src/Contact.php    demandes de contact
public/uploads/         photos envoyées              src/Auth.php       connexion admin/client, jetons
database/*.sql          schémas SQLite et MySQL      src/Favoris.php    favoris clients
scripts/seed.php        initialisation               src/Externes.php   API externes
tests/api_test.php      tests de bout en bout        src/routes.php     liste des routes
```
