# Vitrine Auto · Frontend Angular

Site de vente de voitures neuves et d'occasion (France), en **Angular 22** (composants autonomes, signals, sans zone.js), HTML et CSS. Il consomme l'API PHP du dossier `../backend/`.

> Nom, adresse, téléphone et e-mail du garage sont des **exemples** (garage fictif « Vitrine Auto ») : à changer dans `src/app/core/config.ts`.

## Lancer en local

```bash
# 1. API PHP (dans ../backend) : la base SQLite se crée et se remplit seule au premier appel
php -S localhost:8000 -t public public/index.php

# 2. Frontend (dans ce dossier)
npm install
npm start            # http://localhost:4200, /api est redirigé vers localhost:8000 (proxy.conf.json)
```

Comptes de test (avec ou sans API) : client `client@demo.fr` / `client123`, admin `admin@demo.fr` / `admin123`.
Sans API, le site passe tout seul en **mode démo** : stock d'exemple, données gardées dans le navigateur.

## Pages

| Côté client | Route |
|---|---|
| Accueil (recherche rapide, arrivages, marques) | `/` |
| Catalogue filtré (état, marque, prix, km, énergie, boîte, année, carrosserie, recherche, tri, pagination). Les filtres sont dans l'URL, donc partageables | `/catalogue?etat=occasion&marque=Peugeot` |
| Fiche véhicule (galerie photos, caractéristiques, Crit'Air, simulateur de mensualité avec mentions légales, favoris, partage, véhicules similaires) | `/vehicule/:id` |
| Contact : essai, renseignement, reprise, financement (validation téléphone FR, consentement RGPD) | `/contact?type=essai&vehicule=3` |
| Espace client : connexion / inscription | `/compte/connexion` |
| Espace client : favoris et suivi des demandes | `/compte` |

| Côté admin (rôle `admin`) | Route |
|---|---|
| Connexion | `/admin/connexion` |
| Tableau de bord (stock, demandes à traiter, valeur du stock) | `/admin` |
| Liste des véhicules (recherche, filtres, suppression) | `/admin/vehicules` |
| Ajout / modification (photos par envoi ou URL, pré-remplissage par n° VIN, modèles suggérés) | `/admin/vehicules/nouveau`, `/admin/vehicules/:id` |
| Demandes reçues (changement de statut) | `/admin/demandes` |

## API utilisées

API PHP du backend (`src/app/core/*.service.ts`) : `/api/vehicules`, `/api/contact`, `/api/auth/*`, `/api/client/*`, `/api/admin/*`.
Jeton Bearer ajouté automatiquement par `authInterceptor`.
API externes, appelées via le backend : décodage VIN et liste des modèles (NHTSA vPIC) dans le formulaire admin.

## Structure

```
src/app/
  core/       config, modèle Vehicule, services (véhicules, auth, favoris, demandes, admin), pipes € et km
  shared/     carte véhicule, illustration SVG (affichée tant qu'il n'y a pas de photo)
  layout/     en-tête, pied de page
  pages/      accueil, catalogue, vehicule, contact, compte, admin, introuvable
public/logos/ logos de marques (Simple Icons, CC0)
```

## Mise en production

`npm run build` produit `dist/frontend/browser/` (fichiers statiques). Les servir sur le même domaine que l'API (`/api`),
avec une règle qui renvoie toutes les autres URL vers `index.html` (ex. Apache : `FallbackResource /index.html`).
Les photos du dossier `site-voitures/images/` sont appelées sous `/images/...` : en production, servir ce dossier sur le domaine (ou le copier dans `dist/frontend/browser/images/`).
