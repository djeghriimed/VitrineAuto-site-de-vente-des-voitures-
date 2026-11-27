import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { firstValueFrom, timeout } from 'rxjs';
import { SITE } from './config';
import { stockage } from './stockage';
import { VehiculeService } from './vehicule.service';

export interface Utilisateur {
  id: number;
  prenom: string;
  nom: string;
  email: string;
  telephone?: string;
  role: 'admin' | 'client';
}
interface Session { token: string; utilisateur: Utilisateur; }

/** Comptes de démonstration, utilisés UNIQUEMENT quand l'API PHP ne répond pas. */
export const COMPTES_DEMO = {
  admin: { email: 'admin@demo.fr', mot_de_passe: 'admin123' },
  client: { email: 'client@demo.fr', mot_de_passe: 'client123' },
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private stock = inject(VehiculeService);
  private session = signal<Session | null>(stockage.lire<Session | null>('va-session', null));

  readonly utilisateur = computed(() => this.session()?.utilisateur ?? null);
  readonly token = computed(() => this.session()?.token ?? null);
  readonly estAdmin = computed(() => this.utilisateur()?.role === 'admin');
  readonly estConnecte = computed(() => !!this.session());

  async connexion(email: string, mot_de_passe: string): Promise<Utilisateur> {
    await this.stock.charger();
    if (this.stock.modeDemo()) return this.connexionDemo(email, mot_de_passe);
    const s = await firstValueFrom(
      this.http.post<Session>(`${SITE.apiUrl}/auth/connexion`, { email, mot_de_passe }).pipe(timeout(10000)),
    );
    this.ouvrir(s);
    return s.utilisateur;
  }

  async inscription(d: { prenom: string; nom: string; email: string; telephone: string; mot_de_passe: string; consentement: boolean }) {
    await this.stock.charger();
    if (this.stock.modeDemo()) {
      const u: Utilisateur = { id: Date.now(), prenom: d.prenom, nom: d.nom, email: d.email, telephone: d.telephone, role: 'client' };
      this.ouvrir({ token: 'demo', utilisateur: u });
      return u;
    }
    const s = await firstValueFrom(this.http.post<Session>(`${SITE.apiUrl}/auth/inscription`, d).pipe(timeout(10000)));
    this.ouvrir(s);
    return s.utilisateur;
  }

  deconnexion() {
    const t = this.token();
    if (t && t !== 'demo') this.http.post(`${SITE.apiUrl}/auth/deconnexion`, {}).subscribe({ error: () => {} });
    this.session.set(null);
    stockage.ecrire('va-session', null);
  }

  private ouvrir(s: Session) {
    this.session.set(s);
    stockage.ecrire('va-session', s);
  }

  private connexionDemo(email: string, mdp: string): Utilisateur {
    const e = email.trim().toLowerCase();
    let u: Utilisateur | null = null;
    if (e === COMPTES_DEMO.admin.email && mdp === COMPTES_DEMO.admin.mot_de_passe)
      u = { id: 1, prenom: 'Admin', nom: 'Démo', email: e, role: 'admin' };
    else if (e === COMPTES_DEMO.client.email && mdp === COMPTES_DEMO.client.mot_de_passe)
      u = { id: 2, prenom: 'Camille', nom: 'Martin', email: e, telephone: '06 12 34 56 78', role: 'client' };
    if (!u) throw new Error('E-mail ou mot de passe incorrect.');
    this.ouvrir({ token: 'demo', utilisateur: u });
    return u;
  }
}

/** Message d'erreur lisible à partir d'une erreur HTTP de l'API ({erreur: "..."}). */
export function messageErreur(e: unknown, defaut = 'Une erreur est survenue. Réessayez dans un instant.'): string {
  if (e instanceof HttpErrorResponse) {
    if (e.status === 0) return 'Le serveur ne répond pas. Vérifiez votre connexion.';
    const champs = e.error?.champs ? Object.values(e.error.champs as Record<string, string>).join(' ') : '';
    const base = e.error?.erreur || e.error?.message || (e.status === 401 ? 'E-mail ou mot de passe incorrect.' : defaut);
    return champs ? `${base} ${champs}` : base;
  }
  return e instanceof Error && e.message ? e.message : defaut;
}

/** Ajoute le jeton Bearer aux appels vers l'API PHP. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const t = auth.token();
  if (t && t !== 'demo' && req.url.startsWith(SITE.apiUrl)) {
    req = req.clone({ setHeaders: { Authorization: `Bearer ${t}` } });
  }
  return next(req);
};

export const clientGuard: CanActivateFn = (_r, state) => {
  const auth = inject(AuthService);
  return auth.estConnecte() || inject(Router).createUrlTree(['/compte/connexion'], { queryParams: { retour: state.url } });
};

export const adminGuard: CanActivateFn = (_r, state) => {
  const auth = inject(AuthService);
  return auth.estAdmin() || inject(Router).createUrlTree(['/admin/connexion'], { queryParams: { retour: state.url } });
};
