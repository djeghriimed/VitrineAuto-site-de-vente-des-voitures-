import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminService, Stats } from '../../core/admin.service';
import { messageErreur } from '../../core/auth.service';
import { Demande, DemandesService, LIBELLE_TYPE } from '../../core/demandes.service';
import { EurPipe } from '../../core/format';

@Component({
  selector: 'app-tableau-de-bord',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, EurPipe, DatePipe],
  template: `
    <div class="head">
      <h1 class="page-title">Tableau de bord</h1>
      <a class="btn btn-primary" routerLink="/admin/vehicules/nouveau">+ Ajouter un véhicule</a>
    </div>
    @if (erreur()) { <div class="alert alert-err">{{ erreur() }}</div> }
    @if (stats(); as s) {
      <div class="tiles num">
        <a class="tile" routerLink="/admin/vehicules"><span class="lbl">Véhicules en ligne</span><strong>{{ s.vehicules_total }}</strong><small>{{ s.vehicules_neufs }} neufs · {{ s.vehicules_occasion }} occasions</small></a>
        <a class="tile accent" routerLink="/admin/demandes" [queryParams]="{ statut: 'nouvelle' }"><span class="lbl">Demandes à traiter</span><strong>{{ s.demandes_nouvelles }}</strong><small>sur {{ s.demandes_total }} au total</small></a>
        <div class="tile"><span class="lbl">Valeur du stock</span><strong>{{ s.valeur_stock | eur }}</strong><small>prix affichés TTC</small></div>
        @if (s.vehicules_reserves != null) {
          <div class="tile"><span class="lbl">Réservés · vendus</span><strong>{{ s.vehicules_reserves }} · {{ s.vehicules_vendus }}</strong><small>{{ s.brouillons ?? 0 }} brouillon(s)</small></div>
        }
        @if (s.clients_total != null) {
          <div class="tile"><span class="lbl">Comptes clients</span><strong>{{ s.clients_total }}</strong><small>inscrits</small></div>
        }
      </div>
    } @else if (!erreur()) {
      <p class="muted">Chargement…</p>
    }

    <h2>Dernières demandes</h2>
    @if (dernieres().length) {
      <div class="table-wrap">
        <table class="data">
          <thead><tr><th>Date</th><th>Client</th><th>Demande</th><th>Statut</th></tr></thead>
          <tbody>
            @for (d of dernieres(); track d.id) {
              <tr>
                <td class="num">{{ d.cree_le | date: 'dd/MM HH:mm' }}</td>
                <td>{{ d.prenom }} {{ d.nom }}</td>
                <td>{{ libType[d.type] }}</td>
                <td><span class="statut" [class]="d.statut">{{ d.statut === 'nouvelle' ? 'Nouvelle' : d.statut === 'en_cours' ? 'En cours' : 'Traitée' }}</span></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
      <p><a routerLink="/admin/demandes">Toutes les demandes</a></p>
    } @else {
      <div class="empty">Aucune demande pour l'instant.</div>
    }
  `,
  styles: `
    .head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 20px; }
    .tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 14px; }
    .tile { background: var(--surface); border: 1px solid var(--line); border-radius: var(--r); padding: 16px 18px; display: grid; gap: 4px; text-decoration: none; }
    a.tile:hover { border-color: var(--fg); }
    .tile strong { font-family: var(--font-display); font-size: 2.2rem; line-height: 1.1; }
    .tile small { color: var(--muted); }
    .tile.accent { border-top: 4px solid var(--accent); }
    h2 { font-size: 1.5rem; text-transform: uppercase; margin: 32px 0 12px; }
    p { margin-top: 12px; }
  `,
})
export class TableauDeBord {
  private admin = inject(AdminService);
  private demandes = inject(DemandesService);
  protected libType = LIBELLE_TYPE;
  protected stats = signal<Stats | null>(null);
  protected dernieres = signal<Demande[]>([]);
  protected erreur = signal('');

  constructor() {
    this.admin.stats().then((s) => this.stats.set(s)).catch((e) => this.erreur.set(messageErreur(e)));
    this.demandes.toutes().then((d) => this.dernieres.set(d.slice(0, 5))).catch(() => {});
  }
}
