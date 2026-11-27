import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { SITE } from './config';
import { DemandesService } from './demandes.service';
import { VehiculeService } from './vehicule.service';

export interface Stats {
  vehicules_total: number;
  vehicules_neufs: number;
  vehicules_occasion: number;
  vehicules_reserves?: number;
  vehicules_vendus?: number;
  brouillons?: number;
  demandes_nouvelles: number;
  demandes_total: number;
  clients_total?: number;
  valeur_stock: number;
}

export interface Referentiel {
  energies: string[];
  boites: string[];
  formes: string[];
  statuts: string[];
  etats: string[];
}

export const REFERENTIEL_DEFAUT: Referentiel = {
  energies: ['Essence', 'Diesel', 'Hybride', 'Hybride rechargeable', 'Électrique', 'GPL'],
  boites: ['Manuelle', 'Automatique'],
  formes: ['citadine', 'berline', 'suv', 'break', 'monospace', 'coupe', 'cabriolet', 'utilitaire'],
  statuts: ['disponible', 'reserve', 'vendu', 'brouillon'],
  etats: ['neuf', 'occasion'],
};

export interface InfosVin {
  marque: string | null;
  modele: string | null;
  annee: number | null;
  energie: string | null;
  puissance_ch: number | null;
  portes: number | null;
  remarque?: string;
}

/** Appels réservés à l'administration (stats, référentiel, API externes VIN / modèles). */
@Injectable({ providedIn: 'root' })
export class AdminService {
  private http = inject(HttpClient);
  private stock = inject(VehiculeService);
  private demandes = inject(DemandesService);

  async stats(): Promise<Stats> {
    await this.stock.charger();
    if (!this.stock.modeDemo()) {
      return firstValueFrom(this.http.get<Stats>(`${SITE.apiUrl}/admin/stats`).pipe(timeout(10000)));
    }
    const v = this.stock.vehicules();
    const d = await this.demandes.toutes();
    return {
      vehicules_total: v.length,
      vehicules_neufs: v.filter((x) => x.etat === 'neuf').length,
      vehicules_occasion: v.filter((x) => x.etat === 'occasion').length,
      demandes_nouvelles: d.filter((x) => x.statut === 'nouvelle').length,
      demandes_total: d.length,
      valeur_stock: v.reduce((s, x) => s + x.prix, 0),
    };
  }

  async referentiel(): Promise<Referentiel> {
    if (this.stock.modeDemo()) return REFERENTIEL_DEFAUT;
    try {
      const r: any = await firstValueFrom(this.http.get(`${SITE.apiUrl}/admin/referentiel`).pipe(timeout(8000)));
      return { ...REFERENTIEL_DEFAUT, ...Object.fromEntries(Object.entries(r ?? {}).filter(([, x]) => Array.isArray(x))) };
    } catch {
      return REFERENTIEL_DEFAUT;
    }
  }

  /** Pré-remplissage depuis le n° VIN (API externe NHTSA, via le backend). */
  decoderVin(vin: string) {
    return firstValueFrom(this.http.get<InfosVin>(`${SITE.apiUrl}/admin/externe/vin/${encodeURIComponent(vin)}`).pipe(timeout(15000)));
  }

  /** Modèles connus d'une marque (API externe NHTSA, via le backend). */
  async modeles(marque: string): Promise<string[]> {
    if (this.stock.modeDemo() || !marque) return [];
    try {
      const r: any = await firstValueFrom(this.http.get(`${SITE.apiUrl}/admin/externe/modeles`, { params: { marque } }).pipe(timeout(15000)));
      return Array.isArray(r) ? r : r?.data ?? [];
    } catch {
      return [];
    }
  }
}
