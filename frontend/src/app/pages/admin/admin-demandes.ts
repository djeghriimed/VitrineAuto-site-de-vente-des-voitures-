import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { messageErreur } from '../../core/auth.service';
import { Demande, DemandesService, LIBELLE_STATUT, LIBELLE_TYPE, StatutDemande } from '../../core/demandes.service';
import { titre } from '../../core/vehicule';
import { VehiculeService } from '../../core/vehicule.service';

@Component({
  selector: 'app-admin-demandes',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe, RouterLink],
  template: `
    <h1 class="page-title">Demandes reçues</h1>
    <div class="seg filtres" role="group" aria-label="Filtrer par statut">
      <button type="button" [attr.aria-pressed]="filtre() === ''" (click)="filtre.set('')">Toutes ({{ liste().length }})</button>
      @for (s of statuts; track s[0]) {
        <button type="button" [attr.aria-pressed]="filtre() === s[0]" (click)="filtre.set(s[0])">{{ s[1] }} ({{ compte(s[0]) }})</button>
      }
    </div>
    @if (erreur()) { <div class="alert alert-err" role="alert">{{ erreur() }}</div> }
    @if (chargement()) {
      <p class="muted">Chargement…</p>
    } @else if (!visibles().length) {
      <div class="empty">Aucune demande dans cette catégorie.</div>
    } @else {
      <div class="cards">
        @for (d of visibles(); track d.id) {
          <article class="dem" [class.nouvelle]="d.statut === 'nouvelle'">
            <header>
              <div>
                <strong>{{ libType[d.type] ?? d.type }}</strong>
                <span class="muted num"> · {{ d.cree_le | date: 'dd/MM/yyyy HH:mm' }}</span>
              </div>
              <label class="st">
                <span class="visually-hidden">Statut</span>
                <select [value]="d.statut" (change)="changer(d, $any($event.target).value)">
                  @for (s of statuts; track s[0]) { <option [value]="s[0]" [selected]="s[0] === d.statut">{{ s[1] }}</option> }
                </select>
              </label>
            </header>
            <div class="who">
              <span>{{ d.prenom }} {{ d.nom }}</span>
              <a [href]="'tel:' + d.telephone" class="num">{{ d.telephone }}</a>
              <a [href]="'mailto:' + d.email">{{ d.email }}</a>
            </div>
            @if (vehicule(d.vehicule_id); as v) {
              <div>Véhicule : <a [routerLink]="['/vehicule', v.id]" target="_blank">{{ titre(v) }} {{ v.version }}</a></div>
            }
            @if (d.date_essai) { <div>Date d'essai souhaitée : <strong>{{ d.date_essai | date: 'EEEE d MMMM' }}</strong></div> }
            @if (d.message) { <p class="msg">{{ d.message }}</p> }
          </article>
        }
      </div>
    }
  `,
  styles: `
    .filtres { margin: 16px 0 18px; max-width: 640px; }
    .cards { display: grid; gap: 12px; }
    .dem { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r); padding: 16px 18px; display: grid; gap: 8px; }
    .dem.nouvelle { border-left: 4px solid var(--accent); }
    header { display: flex; justify-content: space-between; gap: 12px; align-items: center; flex-wrap: wrap; }
    .st select { width: auto; min-height: 36px; padding: 4px 10px; }
    .who { display: flex; flex-wrap: wrap; gap: 6px 18px; }
    .msg { margin: 0; background: var(--bg); border-radius: 6px; padding: 10px 12px; white-space: pre-line; }
    @media (max-width: 600px) { .filtres { grid-auto-flow: row; grid-template-columns: 1fr 1fr; } }
  `,
})
export class AdminDemandes {
  /** ?statut=nouvelle depuis le tableau de bord. */
  readonly statut = input<string>();
  private service = inject(DemandesService);
  private stock = inject(VehiculeService);
  protected titre = titre;
  protected libType = LIBELLE_TYPE as Record<string, string>;
  protected statuts = Object.entries(LIBELLE_STATUT) as [StatutDemande, string][];
  protected liste = signal<Demande[]>([]);
  protected filtre = signal<string>('');
  protected chargement = signal(true);
  protected erreur = signal('');
  protected visibles = computed(() => this.liste().filter((d) => !this.filtre() || d.statut === this.filtre()));

  constructor() {
    effect(() => this.filtre.set(this.statut() ?? ''));
    this.service
      .toutes()
      .then((l) => this.liste.set(l))
      .catch((e) => this.erreur.set(messageErreur(e)))
      .finally(() => this.chargement.set(false));
  }

  protected compte(s: string) {
    return this.liste().filter((d) => d.statut === s).length;
  }
  protected vehicule(id: number | null) {
    return id == null ? undefined : this.stock.vehicules().find((v) => v.id === +id);
  }

  async changer(d: Demande, statut: StatutDemande) {
    const avant = d.statut;
    this.liste.update((l) => l.map((x) => (x.id === d.id ? { ...x, statut } : x)));
    try {
      await this.service.changerStatut(d.id, statut);
    } catch (e) {
      this.liste.update((l) => l.map((x) => (x.id === d.id ? { ...x, statut: avant } : x)));
      this.erreur.set(messageErreur(e));
    }
  }
}
