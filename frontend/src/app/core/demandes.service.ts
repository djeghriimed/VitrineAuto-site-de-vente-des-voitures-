import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { AuthService } from './auth.service';
import { SITE } from './config';
import { stockage } from './stockage';
import { toutesLesPages } from './pagination';
import { VehiculeService } from './vehicule.service';

export type TypeDemande = 'essai' | 'info' | 'reprise' | 'financement';
export type StatutDemande = 'nouvelle' | 'en_cours' | 'traitee';

export const LIBELLE_TYPE: Record<TypeDemande, string> = {
  essai: "Demande d'essai", info: 'Renseignement', reprise: 'Estimation de reprise', financement: 'Financement',
};
export const LIBELLE_STATUT: Record<StatutDemande, string> = { nouvelle: 'Nouvelle', en_cours: 'En cours', traitee: 'Traitée' };

/** Corps envoyé à POST /api/contact (contrat défini avec le backend PHP). */
export interface DemandeContact {
  type: TypeDemande;
  vehicule_id: number | null;
  prenom: string;
  nom: string;
  email: string;
  telephone: string;
  date_essai: string | null;
  message: string;
  consentement: boolean;
}
export interface Demande extends DemandeContact {
  id: number;
  statut: StatutDemande;
  cree_le: string;
  utilisateur_id?: number | null;
}

/**
 * Demandes de contact : envoi (public), « mes demandes » (client), gestion (admin).
 * En mode démo (API absente), tout est gardé dans le navigateur.
 */
@Injectable({ providedIn: 'root' })
export class DemandesService {
  private http = inject(HttpClient);
  private stock = inject(VehiculeService);
  private auth = inject(AuthService);

  async envoyer(d: DemandeContact): Promise<void> {
    await this.stock.charger();
    if (this.stock.modeDemo()) {
      const toutes = this.demo();
      toutes.unshift({ ...d, id: Date.now(), statut: 'nouvelle', cree_le: new Date().toISOString(), utilisateur_id: this.auth.utilisateur()?.id ?? null });
      stockage.ecrire('va-demandes', toutes);
      return;
    }
    await firstValueFrom(this.http.post(`${SITE.apiUrl}/contact`, d).pipe(timeout(10000)));
  }

  async mesDemandes(): Promise<Demande[]> {
    await this.stock.charger();
    if (this.stock.modeDemo()) {
      const u = this.auth.utilisateur();
      return this.demo().filter((x) => x.utilisateur_id === u?.id || x.email === u?.email);
    }
    return firstValueFrom(this.http.get<Demande[]>(`${SITE.apiUrl}/client/demandes`).pipe(timeout(10000))).then(liste);
  }

  async toutes(): Promise<Demande[]> {
    await this.stock.charger();
    if (this.stock.modeDemo()) return this.demo();
    return toutesLesPages<Demande>(this.http, `${SITE.apiUrl}/admin/demandes`);
  }

  async changerStatut(id: number, statut: StatutDemande): Promise<void> {
    if (this.stock.modeDemo()) {
      stockage.ecrire('va-demandes', this.demo().map((x) => (x.id === id ? { ...x, statut } : x)));
      return;
    }
    await firstValueFrom(this.http.patch(`${SITE.apiUrl}/admin/demandes/${id}`, { statut }).pipe(timeout(10000)));
  }

  private demo(): Demande[] {
    const d = stockage.lire<Demande[] | null>('va-demandes', null);
    if (d) return d;
    const exemple: Demande[] = [
      { id: 1, type: 'essai', vehicule_id: 3, prenom: 'Camille', nom: 'Martin', email: 'client@demo.fr', telephone: '06 12 34 56 78', date_essai: null, message: 'Disponible samedi matin.', consentement: true, statut: 'nouvelle', cree_le: new Date(Date.now() - 3600e3).toISOString(), utilisateur_id: 2 },
      { id: 2, type: 'reprise', vehicule_id: null, prenom: 'Karim', nom: 'Benali', email: 'k.benali@exemple.fr', telephone: '07 98 76 54 32', date_essai: null, message: 'Clio IV 2016, 120 000 km, bon état.', consentement: true, statut: 'en_cours', cree_le: new Date(Date.now() - 86400e3).toISOString() },
      { id: 3, type: 'info', vehicule_id: 9, prenom: 'Sophie', nom: 'Durand', email: 's.durand@exemple.fr', telephone: '06 11 22 33 44', date_essai: null, message: 'Le véhicule est-il disponible en blanc ?', consentement: true, statut: 'traitee', cree_le: new Date(Date.now() - 3 * 86400e3).toISOString() },
    ];
    stockage.ecrire('va-demandes', exemple);
    return exemple;
  }
}

const liste = (r: any): any[] => (Array.isArray(r) ? r : r?.data ?? []);
