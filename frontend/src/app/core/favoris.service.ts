import { HttpClient } from '@angular/common/http';
import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom, timeout } from 'rxjs';
import { AuthService } from './auth.service';
import { SITE } from './config';
import { stockage } from './stockage';
import { VehiculeService } from './vehicule.service';

/** Favoris du client connecté (API /api/client/favoris, ou navigateur en mode démo). */
@Injectable({ providedIn: 'root' })
export class FavorisService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private stock = inject(VehiculeService);
  private router = inject(Router);

  readonly ids = signal<Set<number>>(new Set());
  readonly vehicules = computed(() => this.stock.vehicules().filter((v) => this.ids().has(v.id)));

  constructor() {
    effect(() => {
      const u = this.auth.utilisateur();
      if (u) this.recharger(u.id);
      else this.ids.set(new Set());
    });
  }

  private async recharger(uid: number) {
    await this.stock.charger();
    if (this.stock.modeDemo()) {
      this.ids.set(new Set(stockage.lire<number[]>(`va-favoris-${uid}`, [])));
      return;
    }
    try {
      const r: any[] = await firstValueFrom(this.http.get<any[]>(`${SITE.apiUrl}/client/favoris`).pipe(timeout(8000)));
      const l = Array.isArray(r) ? r : (r as any)?.data ?? [];
      this.ids.set(new Set(l.map((x: any) => Number(typeof x === 'object' ? x.vehicule_id ?? x.id : x))));
    } catch {
      this.ids.set(new Set());
    }
  }

  /** Ajoute ou retire un favori. Sans compte, renvoie vers la connexion. */
  async basculer(id: number) {
    const u = this.auth.utilisateur();
    if (!u) {
      this.router.navigate(['/compte/connexion'], { queryParams: { retour: this.router.url } });
      return;
    }
    const s = new Set(this.ids());
    const ajout = !s.has(id);
    ajout ? s.add(id) : s.delete(id);
    this.ids.set(s);
    if (this.stock.modeDemo()) {
      stockage.ecrire(`va-favoris-${u.id}`, [...s]);
      return;
    }
    try {
      await firstValueFrom(
        ajout
          ? this.http.post(`${SITE.apiUrl}/client/favoris`, { vehicule_id: id })
          : this.http.delete(`${SITE.apiUrl}/client/favoris/${id}`),
      );
    } catch {
      const r = new Set(this.ids());
      ajout ? r.delete(id) : r.add(id);
      this.ids.set(r);
    }
  }
}
