import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { SITE } from './config';
import { Vehicule, normaliser } from './vehicule';
import { VEHICULES_EXEMPLE } from './vehicules-exemple';
import { toutesLesPages } from './pagination';

/**
 * Charge le stock une fois depuis l'API PHP, puis filtre côté navigateur
 * (un garage a rarement plus de quelques centaines de véhicules).
 * Si l'API ne répond pas, bascule sur le stock d'exemple et passe en « mode démo ».
 */
@Injectable({ providedIn: 'root' })
export class VehiculeService {
  private http = inject(HttpClient);

  readonly vehicules = signal<Vehicule[]>([]);
  readonly chargement = signal(true);
  readonly modeDemo = signal(false);
  private promesse?: Promise<void>;

  readonly marques = computed(() =>
    [...new Set(this.vehicules().map((v) => v.marque))].sort((a, b) => a.localeCompare(b, 'fr')),
  );
  readonly energies = computed(() => {
    const ordre = ['Essence', 'Diesel', 'Hybride', 'Hybride rechargeable', 'Électrique', 'GPL'];
    const presentes = new Set(this.vehicules().map((v) => v.energie));
    return [...ordre.filter((e) => presentes.has(e)), ...[...presentes].filter((e) => !ordre.includes(e))];
  });
  readonly formes = computed(() => [...new Set(this.vehicules().map((v) => v.forme).filter(Boolean) as string[])].sort());
  readonly prixMax = computed(() => Math.max(10000, ...this.vehicules().map((v) => v.prix)));
  readonly kmMax = computed(() => Math.max(0, ...this.vehicules().map((v) => v.km)));

  charger(): Promise<void> {
    this.promesse ??= this.chargerDepuisApi();
    return this.promesse;
  }

  async parId(id: string | number): Promise<Vehicule | undefined> {
    await this.charger();
    return this.vehicules().find((v) => String(v.id) === String(id) || v.slug === id);
  }

  // ---------- Administration ----------

  /** Stock complet pour l'admin (tous statuts : disponible, réservé, vendu). */
  async listeAdmin(): Promise<Vehicule[]> {
    await this.charger();
    if (this.modeDemo()) return this.vehicules();
    return (await toutesLesPages(this.http, `${SITE.apiUrl}/admin/vehicules`)).map(normaliser);
  }

  /** Crée (sans id) ou met à jour un véhicule. */
  async enregistrer(v: Partial<Vehicule>): Promise<Vehicule> {
    let res: Vehicule;
    if (this.modeDemo()) {
      res = normaliser({ ...v, id: v.id ?? Math.max(0, ...this.vehicules().map((x) => x.id)) + 1 });
    } else {
      const r = v.id
        ? await firstValueFrom(this.http.put<any>(`${SITE.apiUrl}/admin/vehicules/${v.id}`, v))
        : await firstValueFrom(this.http.post<any>(`${SITE.apiUrl}/admin/vehicules`, v));
      res = normaliser(r?.data ?? r);
    }
    this.remplacer(res);
    return res;
  }

  async supprimer(id: number): Promise<void> {
    if (!this.modeDemo()) await firstValueFrom(this.http.delete(`${SITE.apiUrl}/admin/vehicules/${id}`));
    this.vehicules.update((l) => l.filter((x) => x.id !== id));
  }

  async ajouterPhoto(id: number, fichier: File): Promise<Vehicule> {
    let res: Vehicule;
    if (this.modeDemo()) {
      const url = await new Promise<string>((ok, ko) => {
        const fr = new FileReader();
        fr.onload = () => ok(String(fr.result));
        fr.onerror = ko;
        fr.readAsDataURL(fichier);
      });
      const v = this.vehicules().find((x) => x.id === id)!;
      res = { ...v, photos: [...v.photos, url] };
    } else {
      const fd = new FormData();
      fd.append('photo', fichier);
      const r = await firstValueFrom(this.http.post<any>(`${SITE.apiUrl}/admin/vehicules/${id}/photos`, fd));
      res = normaliser(r?.data ?? r);
    }
    this.remplacer(res);
    return res;
  }

  async retirerPhoto(id: number, index: number): Promise<Vehicule> {
    let res: Vehicule;
    if (this.modeDemo()) {
      const v = this.vehicules().find((x) => x.id === id)!;
      res = { ...v, photos: v.photos.filter((_, i) => i !== index) };
    } else {
      const r = await firstValueFrom(this.http.delete<any>(`${SITE.apiUrl}/admin/vehicules/${id}/photos/${index}`));
      res = normaliser(r?.data ?? r);
    }
    this.remplacer(res);
    return res;
  }

  private remplacer(v: Vehicule) {
    this.vehicules.update((l) => (l.some((x) => x.id === v.id) ? l.map((x) => (x.id === v.id ? v : x)) : [v, ...l]));
  }

  private async chargerDepuisApi() {
    try {
      const liste = await toutesLesPages(this.http, `${SITE.apiUrl}/vehicules`);
      this.vehicules.set(liste.map(normaliser));
    } catch (e) {
      console.warn('[Vitrine Auto] API indisponible, stock d’exemple utilisé.', e);
      this.vehicules.set(VEHICULES_EXEMPLE.map(normaliser));
      this.modeDemo.set(true);
    } finally {
      this.chargement.set(false);
    }
  }
}
