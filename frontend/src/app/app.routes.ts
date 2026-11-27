import { Routes } from '@angular/router';
import { adminGuard, clientGuard } from './core/auth.service';

const T = (t: string) => `${t} · Vitrine Auto`;

export const routes: Routes = [
  // ----- Côté client (site public) -----
  { path: '', title: 'Vitrine Auto · Voitures neuves et d’occasion', loadComponent: () => import('./pages/accueil/accueil').then((m) => m.Accueil) },
  { path: 'catalogue', title: T('Nos véhicules'), loadComponent: () => import('./pages/catalogue/catalogue').then((m) => m.Catalogue) },
  { path: 'vehicule/:id', title: T('Véhicule'), loadComponent: () => import('./pages/vehicule/fiche').then((m) => m.Fiche) },
  { path: 'contact', title: T('Contact et essai'), loadComponent: () => import('./pages/contact/contact').then((m) => m.Contact) },
  { path: 'mentions-legales', title: T('Mentions légales et crédits'), loadComponent: () => import('./pages/mentions/mentions').then((m) => m.Mentions) },

  // ----- Espace client -----
  { path: 'compte/connexion', title: T('Connexion'), loadComponent: () => import('./pages/compte/connexion').then((m) => m.Connexion) },
  { path: 'compte', title: T('Mon espace'), canActivate: [clientGuard], loadComponent: () => import('./pages/compte/espace').then((m) => m.Espace) },

  // ----- Administration -----
  { path: 'admin/connexion', title: T('Administration'), loadComponent: () => import('./pages/admin/admin-connexion').then((m) => m.AdminConnexion) },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () => import('./pages/admin/admin-layout').then((m) => m.AdminLayout),
    children: [
      { path: '', title: T('Tableau de bord'), loadComponent: () => import('./pages/admin/tableau-de-bord').then((m) => m.TableauDeBord) },
      { path: 'vehicules', title: T('Véhicules'), loadComponent: () => import('./pages/admin/admin-vehicules').then((m) => m.AdminVehicules) },
      { path: 'vehicules/nouveau', title: T('Nouveau véhicule'), loadComponent: () => import('./pages/admin/vehicule-form').then((m) => m.VehiculeForm) },
      { path: 'vehicules/:id', title: T('Modifier un véhicule'), loadComponent: () => import('./pages/admin/vehicule-form').then((m) => m.VehiculeForm) },
      { path: 'demandes', title: T('Demandes'), loadComponent: () => import('./pages/admin/admin-demandes').then((m) => m.AdminDemandes) },
    ],
  },

  { path: '**', title: T('Page introuvable'), loadComponent: () => import('./pages/introuvable/introuvable').then((m) => m.Introuvable) },
];
