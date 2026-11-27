import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AuthService } from '../core/auth.service';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { SITE } from '../core/config';

@Component({
  selector: 'app-entete',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <a class="skip" href="#contenu">Aller au contenu</a>
    <header class="top">
      <div class="wrap bar">
        <a class="logo" routerLink="/" [attr.aria-label]="site.nom + ', accueil'" (click)="ouvert.set(false)">
          <span class="f">F</span><span class="n">{{ site.nom }}</span>
        </a>
        <button class="burger" type="button" (click)="ouvert.set(!ouvert())"
          [attr.aria-expanded]="ouvert()" aria-controls="nav-principale">
          <span class="visually-hidden">Menu</span>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path [attr.d]="ouvert() ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16'" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/></svg>
        </button>
        <nav class="main" id="nav-principale" aria-label="Navigation principale" [class.open]="ouvert()">
          <a routerLink="/" routerLinkActive="actif" [routerLinkActiveOptions]="{ exact: true }" ariaCurrentWhenActive="page" (click)="ouvert.set(false)">Accueil</a>
          <a routerLink="/catalogue" routerLinkActive="actif" ariaCurrentWhenActive="page" (click)="ouvert.set(false)">Nos véhicules</a>
          <a [routerLink]="['/catalogue']" [queryParams]="{ etat: 'neuf' }" (click)="ouvert.set(false)">Neuf</a>
          <a [routerLink]="['/catalogue']" [queryParams]="{ etat: 'occasion' }" (click)="ouvert.set(false)">Occasion</a>
          <a routerLink="/contact" routerLinkActive="actif" ariaCurrentWhenActive="page" (click)="ouvert.set(false)">Contact et essai</a>
        </nav>
        <a class="tel num" [href]="'tel:' + site.telephoneLien">{{ site.telephone }}</a>
        @if (auth.estAdmin()) {
          <a class="compte" routerLink="/admin">Administration</a>
        } @else {
          <a class="compte" [routerLink]="auth.estConnecte() ? '/compte' : '/compte/connexion'">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" fill="none" stroke="currentColor" stroke-width="2"/></svg>
            <span>{{ auth.utilisateur()?.prenom ?? 'Mon compte' }}</span>
          </a>
        }
      </div>
    </header>
  `,
  styles: `
    .skip { position: absolute; left: -999px; top: 8px; z-index: 100; background: var(--accent); color: var(--accent-fg); padding: 8px 14px; border-radius: 6px; }
    .skip:focus { left: 8px; }
    header.top { position: sticky; top: 0; z-index: 20; background: var(--surface); border-bottom: 1px solid var(--line); }
    .bar { display: flex; align-items: center; gap: 24px; min-height: 64px; }
    .logo { display: flex; align-items: stretch; text-decoration: none; font-family: var(--font-display); font-weight: 700; font-size: 1.35rem; letter-spacing: .04em; border: 2px solid var(--fg); border-radius: 6px; overflow: hidden; }
    .logo .f { background: var(--plate); color: var(--plate-fg); padding: 2px 6px; font-size: .8rem; display: grid; place-items: center; }
    .logo .n { padding: 2px 10px; text-transform: uppercase; white-space: nowrap; }
    @media (max-width: 400px) { .logo { font-size: 1.1rem; } .bar { gap: 10px; } }
    nav.main { display: flex; gap: 4px; }
    nav.main a { text-decoration: none; padding: 8px 12px; border-radius: 6px; font-weight: 500; }
    nav.main a:hover, nav.main a.actif { background: var(--chip); }
    .tel { margin-left: auto; font-weight: 600; white-space: nowrap; text-decoration: none; }
    .compte { display: inline-flex; align-items: center; gap: 6px; text-decoration: none; font-weight: 600; padding: 8px 12px; border: 1px solid var(--line); border-radius: 8px; white-space: nowrap; }
    .compte:hover { border-color: var(--fg); }
    .burger { display: none; margin-left: auto; width: 44px; height: 44px; border: 1px solid var(--line); border-radius: 8px; background: var(--surface); color: var(--fg); cursor: pointer; place-items: center; }
    @media (max-width: 900px) {
      .compte { display: inline-flex; align-items: center; gap: 6px; text-decoration: none; font-weight: 600; padding: 8px 12px; border: 1px solid var(--line); border-radius: 8px; white-space: nowrap; }
    .compte:hover { border-color: var(--fg); }
    .burger { display: grid; }
      .tel { display: none; }
      nav.main { display: none; position: absolute; inset: 64px 0 auto 0; background: var(--surface); border-bottom: 1px solid var(--line); box-shadow: 0 12px 24px rgba(0,0,0,.12); flex-direction: column; padding: 8px 16px 16px; }
      nav.main.open { display: flex; }
      nav.main a { padding: 14px 12px; }
    }
  `,
})
export class Entete {
  protected site = SITE;
  protected ouvert = signal(false);
  protected auth = inject(AuthService);
}
