import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService, messageErreur } from '../../core/auth.service';
import { Demande, DemandesService, LIBELLE_STATUT, LIBELLE_TYPE } from '../../core/demandes.service';
import { FavorisService } from '../../core/favoris.service';
import { titre } from '../../core/vehicule';
import { VehiculeService } from '../../core/vehicule.service';
import { VehiculeCarte } from '../../shared/vehicule-carte';

/** Espace client : favoris et suivi des demandes. */
@Component({
  selector: 'app-espace',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, DatePipe, VehiculeCarte],
  template: `
    @let u = auth.utilisateur();
    <div class="wrap espace">
      <div class="head">
        <div>
          <h1 class="page-title">Bonjour {{ u?.prenom }}</h1>
          <p class="muted">{{ u?.email }}</p>
        </div>
        <div class="acts">
          <a class="btn btn-primary" routerLink="/contact">Nouvelle demande</a>
          <button type="button" class="btn btn-ghost" (click)="deconnexion()">Se déconnecter</button>
        </div>
      </div>

      <section aria-labelledby="t-fav">
        <h2 id="t-fav">Mes favoris <span class="muted num">({{ favoris.vehicules().length }})</span></h2>
        @if (favoris.vehicules().length) {
          <div class="grid">@for (v of favoris.vehicules(); track v.id) { <app-vehicule-carte [vehicule]="v" /> }</div>
        } @else {
          <div class="empty">Aucun favori pour l'instant. Touchez le cœur d'une annonce pour la retrouver ici.<br /><a routerLink="/catalogue">Parcourir le catalogue</a></div>
        }
      </section>

      <section aria-labelledby="t-dem">
        <h2 id="t-dem">Mes demandes</h2>
        @if (chargement()) {
          <p class="muted">Chargement…</p>
        } @else if (erreur()) {
          <div class="alert alert-err">{{ erreur() }}</div>
        } @else if (!demandes().length) {
          <div class="empty">Vous n'avez pas encore envoyé de demande.</div>
        } @else {
          <div class="table-wrap">
            <table class="data">
              <thead><tr><th>Date</th><th>Demande</th><th>Véhicule</th><th>Statut</th></tr></thead>
              <tbody>
                @for (d of demandes(); track d.id) {
                  <tr>
                    <td class="num">{{ d.cree_le | date: 'dd/MM/yyyy' }}</td>
                    <td>{{ libType[d.type] }}@if (d.message) {<div class="muted small">{{ d.message }}</div>}</td>
                    <td>@if (vehicule(d.vehicule_id); as v) { <a [routerLink]="['/vehicule', v.id]">{{ titre(v) }}</a> } @else { — }</td>
                    <td><span class="statut" [class]="d.statut">{{ libStatut[d.statut] }}</span></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    </div>
  `,
  styles: `
    .espace { padding-block: 32px 64px; display: grid; gap: 36px; }
    .head { display: flex; justify-content: space-between; align-items: end; gap: 16px; flex-wrap: wrap; }
    .head p { margin: 4px 0 0; }
    .acts { display: flex; gap: 10px; flex-wrap: wrap; }
    h2 { font-size: 1.6rem; text-transform: uppercase; margin-bottom: 14px; }
    .small { font-size: .85rem; max-width: 40ch; }
  `,
})
export class Espace {
  protected auth = inject(AuthService);
  protected favoris = inject(FavorisService);
  private stock = inject(VehiculeService);
  private service = inject(DemandesService);
  private router = inject(Router);
  protected titre = titre;
  protected libType = LIBELLE_TYPE;
  protected libStatut = LIBELLE_STATUT;

  protected demandes = signal<Demande[]>([]);
  protected chargement = signal(true);
  protected erreur = signal('');

  constructor() {
    this.service
      .mesDemandes()
      .then((d) => this.demandes.set(d))
      .catch((e) => this.erreur.set(messageErreur(e)))
      .finally(() => this.chargement.set(false));
  }

  protected vehicule(id: number | null) {
    return id == null ? undefined : this.stock.vehicules().find((v) => v.id === +id);
  }

  deconnexion() {
    this.auth.deconnexion();
    this.router.navigateByUrl('/');
  }
}
