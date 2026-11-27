import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { EurPipe, KmPipe } from '../../core/format';
import { Vehicule } from '../../core/vehicule';
import { VehiculeService } from '../../core/vehicule.service';
import { VehiculeCarte } from '../../shared/vehicule-carte';

const PAR_PAGE = 12;
const sansAccent = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

type Tri = 'recent' | 'prix-asc' | 'prix-desc' | 'km-asc' | 'annee-desc';
const TRIS: Record<Tri, (a: Vehicule, b: Vehicule) => number> = {
  recent: (a, b) => b.annee - a.annee || a.km - b.km,
  'prix-asc': (a, b) => a.prix - b.prix,
  'prix-desc': (a, b) => b.prix - a.prix,
  'km-asc': (a, b) => a.km - b.km,
  'annee-desc': (a, b) => b.annee - a.annee,
};

/**
 * Catalogue : les filtres vivent dans l'URL (?etat=occasion&marque=Peugeot&prix_max=20000…),
 * mêmes noms que les paramètres de GET /api/vehicules, donc une recherche se partage par lien.
 */
@Component({
  selector: 'app-catalogue',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [VehiculeCarte, EurPipe, KmPipe],
  templateUrl: './catalogue.html',
  styleUrl: './catalogue.css',
})
export class Catalogue {
  protected stock = inject(VehiculeService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private qp = toSignal(this.route.queryParams, { initialValue: {} as Params });

  protected filtresOuverts = signal(false);
  protected plafondPrix = computed(() => Math.ceil(this.stock.prixMax() / 5000) * 5000);
  protected plafondKm = computed(() => Math.max(50000, Math.ceil(this.stock.kmMax() / 10000) * 10000));
  protected annees = computed(() => [...new Set(this.stock.vehicules().map((v) => v.annee))].sort((a, b) => b - a));

  protected f = computed(() => {
    const p = this.qp();
    return {
      q: (p['q'] as string) ?? '',
      etat: (p['etat'] as string) ?? 'tous',
      marque: (p['marque'] as string) ?? '',
      energies: p['energie'] ? String(p['energie']).split(',') : [],
      boite: (p['boite'] as string) ?? '',
      forme: (p['forme'] as string) ?? '',
      prixMax: p['prix_max'] ? +p['prix_max'] : null,
      kmMax: p['km_max'] ? +p['km_max'] : null,
      anneeMin: p['annee_min'] ? +p['annee_min'] : null,
      tri: ((p['tri'] as Tri) in TRIS ? p['tri'] : 'recent') as Tri,
      page: Math.max(1, +(p['page'] ?? 1) || 1),
    };
  });

  protected nbActifs = computed(() => {
    const f = this.f();
    return [f.q, f.etat !== 'tous', f.marque, f.energies.length, f.boite, f.forme, f.prixMax, f.kmMax, f.anneeMin].filter(Boolean).length;
  });

  protected resultats = computed(() => {
    const f = this.f();
    const q = sansAccent(f.q.trim());
    return this.stock
      .vehicules()
      .filter((v) =>
        (!v.statut || v.statut === 'disponible' || v.statut === 'reserve') &&
        (f.etat === 'tous' || v.etat === f.etat) &&
        (!f.marque || v.marque === f.marque) &&
        (!f.energies.length || f.energies.includes(v.energie)) &&
        (!f.boite || v.boite === f.boite) &&
        (!f.forme || v.forme === f.forme) &&
        (f.prixMax == null || v.prix <= f.prixMax) &&
        (f.kmMax == null || v.km <= f.kmMax) &&
        (f.anneeMin == null || v.annee >= f.anneeMin) &&
        (!q || sansAccent(`${v.marque} ${v.modele} ${v.version}`).includes(q)),
      )
      .sort(TRIS[f.tri]);
  });
  protected pages = computed(() => Math.max(1, Math.ceil(this.resultats().length / PAR_PAGE)));
  protected page = computed(() => Math.min(this.f().page, this.pages()));
  protected visibles = computed(() => this.resultats().slice((this.page() - 1) * PAR_PAGE, this.page() * PAR_PAGE));

  /** Met à jour un ou plusieurs filtres dans l'URL (une valeur vide retire le filtre). */
  maj(changes: Params, garderPage = false) {
    const p: Params = { ...this.qp(), ...changes };
    if (!garderPage) delete p['page'];
    for (const k of Object.keys(p)) if (p[k] === '' || p[k] == null || p[k] === 'tous') delete p[k];
    this.router.navigate([], { queryParams: p, replaceUrl: true });
  }

  basculerEnergie(e: string, coche: boolean) {
    const s = new Set(this.f().energies);
    coche ? s.add(e) : s.delete(e);
    this.maj({ energie: [...s].join(',') });
  }

  allerPage(n: number) {
    this.maj({ page: n > 1 ? n : '' }, true);
    window.scrollTo({ top: 0 });
  }

  reinitialiser() {
    this.router.navigate([], { queryParams: {}, replaceUrl: true });
  }

  protected libelleForme(f: string) {
    return { suv: 'SUV', coupe: 'Coupé', break: 'Break' }[f] ?? f.charAt(0).toUpperCase() + f.slice(1);
  }
}
