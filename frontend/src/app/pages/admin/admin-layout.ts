import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { VehiculeService } from '../../core/vehicule.service';

@Component({
  selector: 'app-admin-layout',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="admin">
      <aside class="side" aria-label="Administration">
        <div class="who">
          <span class="lbl">Administration</span>
          <strong>{{ auth.utilisateur()?.prenom }} {{ auth.utilisateur()?.nom }}</strong>
        </div>
        <nav>
          <a routerLink="/admin" routerLinkActive="actif" [routerLinkActiveOptions]="{ exact: true }" ariaCurrentWhenActive="page">Tableau de bord</a>
          <a routerLink="/admin/vehicules" routerLinkActive="actif" ariaCurrentWhenActive="page">Véhicules</a>
          <a routerLink="/admin/demandes" routerLinkActive="actif" ariaCurrentWhenActive="page">Demandes</a>
          <a routerLink="/" class="ext">Voir le site</a>
        </nav>
        <button type="button" class="btn btn-ghost btn-sm" (click)="deconnexion()">Se déconnecter</button>
        @if (stock.modeDemo()) { <p class="demo-note">Mode démo : les modifications restent dans ce navigateur.</p> }
      </aside>
      <section class="content"><router-outlet /></section>
    </div>
  `,
  styles: `
    .admin { display: grid; grid-template-columns: 230px 1fr; min-height: calc(100vh - 65px); }
    .side { background: var(--surface); border-right: 1px solid var(--line); padding: 24px 16px; display: flex; flex-direction: column; gap: 18px; }
    .who { display: grid; gap: 2px; }
    nav { display: grid; gap: 4px; }
    nav a { text-decoration: none; padding: 10px 12px; border-radius: 6px; font-weight: 500; }
    nav a:hover, nav a.actif { background: var(--chip); }
    nav a.actif { box-shadow: inset 3px 0 0 var(--accent); }
    .ext { color: var(--muted); }
    .demo-note { font-size: .82rem; margin: 0; }
    .content { padding: 28px max(16px, 3vw) 56px; min-width: 0; }
    @media (max-width: 860px) {
      .admin { grid-template-columns: 1fr; }
      .side { border-right: 0; border-bottom: 1px solid var(--line); padding: 14px 16px; flex-direction: row; flex-wrap: wrap; align-items: center; }
      .who { display: none; }
      nav { display: flex; flex-wrap: wrap; flex: 1; }
      .demo-note { width: 100%; }
    }
  `,
})
export class AdminLayout {
  protected auth = inject(AuthService);
  protected stock = inject(VehiculeService);
  private router = inject(Router);
  deconnexion() {
    this.auth.deconnexion();
    this.router.navigateByUrl('/admin/connexion');
  }
}
