import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { messageErreur } from '../../core/auth.service';
import { EurPipe, KmPipe } from '../../core/format';
import { titre, Vehicule } from '../../core/vehicule';
import { VehiculeService } from '../../core/vehicule.service';

const LIB_STATUT: Record<string, string> = { disponible: 'Disponible', reserve: 'Réservé', vendu: 'Vendu', brouillon: 'Brouillon' };

@Component({
  selector: 'app-admin-vehicules',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, EurPipe, KmPipe],
  template: `
    <div class="head">
      <h1 class="page-title">Véhicules <span class="muted num">({{ filtres().length }})</span></h1>
      <a class="btn btn-primary" routerLink="/admin/vehicules/nouveau">+ Ajouter un véhicule</a>
    </div>
    <div class="bar">
      <input type="search" placeholder="Rechercher (marque, modèle, version)…" aria-label="Rechercher" [value]="q()" (input)="q.set($any($event.target).value)" />
      <select aria-label="Filtrer par état" (change)="etat.set($any($event.target).value)">
        <option value="">Neufs et occasions</option><option value="neuf">Neufs</option><option value="occasion">Occasions</option>
      </select>
      <select aria-label="Filtrer par statut" (change)="statut.set($any($event.target).value)">
        <option value="">Tous les statuts</option>
        @for (s of statuts; track s[0]) { <option [value]="s[0]">{{ s[1] }}</option> }
      </select>
    </div>
    @if (erreur()) { <div class="alert alert-err" role="alert">{{ erreur() }}</div> }
    @if (chargement()) {
      <p class="muted">Chargement…</p>
    } @else {
      <div class="table-wrap">
        <table class="data">
          <thead><tr><th>Photo</th><th>Véhicule</th><th>État</th><th>Année · km</th><th>Prix</th><th>Statut</th><th><span class="visually-hidden">Actions</span></th></tr></thead>
          <tbody>
            @for (v of filtres(); track v.id) {
              <tr>
                <td class="ph">@if (v.photos.length) { <img [src]="v.photos[0]" alt="" /> } @else { <span class="nophoto">—</span> }</td>
                <td><a [routerLink]="['/admin/vehicules', v.id]"><strong>{{ titre(v) }}</strong></a><div class="muted small">{{ v.version }}</div></td>
                <td>{{ v.etat === 'neuf' ? 'Neuf' : 'Occasion' }}</td>
                <td class="num">{{ v.annee }} · {{ v.km | km }}</td>
                <td class="num"><strong>{{ v.prix | eur }}</strong></td>
                <td><span class="statut" [class.traitee]="(v.statut ?? 'disponible') === 'disponible'">{{ libStatut[v.statut ?? 'disponible'] ?? v.statut }}</span></td>
                <td class="acts">
                  <a class="btn btn-ghost btn-sm" [routerLink]="['/admin/vehicules', v.id]">Modifier</a>
                  <button type="button" class="btn btn-danger btn-sm" (click)="supprimer(v)">Supprimer</button>
                </td>
              </tr>
            } @empty {
              <tr><td colspan="7" class="muted">Aucun véhicule.</td></tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
  styles: `
    .head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 16px; }
    .bar { display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 10px; margin-bottom: 14px; }
    .ph img { width: 72px; height: 48px; object-fit: cover; border-radius: 4px; display: block; }
    .nophoto { display: grid; place-items: center; width: 72px; height: 48px; background: var(--chip); border-radius: 4px; color: var(--muted); }
    .small { font-size: .85rem; }
    .acts { white-space: nowrap; text-align: right; }
    .acts .btn + .btn { margin-left: 6px; }
    @media (max-width: 700px) { .bar { grid-template-columns: 1fr; } }
  `,
})
export class AdminVehicules {
  private stock = inject(VehiculeService);
  protected titre = titre;
  protected libStatut = LIB_STATUT;
  protected statuts = Object.entries(LIB_STATUT);
  protected liste = signal<Vehicule[]>([]);
  protected chargement = signal(true);
  protected erreur = signal('');
  protected q = signal('');
  protected etat = signal('');
  protected statut = signal('');

  protected filtres = computed(() => {
    const q = this.q().trim().toLowerCase();
    return this.liste().filter(
      (v) =>
        (!this.etat() || v.etat === this.etat()) &&
        (!this.statut() || (v.statut ?? 'disponible') === this.statut()) &&
        (!q || `${v.marque} ${v.modele} ${v.version}`.toLowerCase().includes(q)),
    );
  });

  constructor() {
    this.stock
      .listeAdmin()
      .then((l) => this.liste.set(l))
      .catch((e) => this.erreur.set(messageErreur(e)))
      .finally(() => this.chargement.set(false));
  }

  async supprimer(v: Vehicule) {
    if (!confirm(`Supprimer définitivement l'annonce ${titre(v)} (${v.version}) et ses photos ?`)) return;
    try {
      await this.stock.supprimer(v.id);
      this.liste.update((l) => l.filter((x) => x.id !== v.id));
    } catch (e) {
      this.erreur.set(messageErreur(e));
    }
  }
}
