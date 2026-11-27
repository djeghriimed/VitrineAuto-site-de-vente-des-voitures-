import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService, COMPTES_DEMO, messageErreur } from '../../core/auth.service';
import { VehiculeService } from '../../core/vehicule.service';

@Component({
  selector: 'app-admin-connexion',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  template: `
    <div class="wrap auth">
      <form class="card-auth" [formGroup]="form" (ngSubmit)="valider()" novalidate>
        <span class="lbl">Espace réservé au garage</span>
        <h1>Administration</h1>
        <div class="field"><label for="a-email">E-mail</label><input id="a-email" type="email" formControlName="email" autocomplete="username" /></div>
        <div class="field"><label for="a-mdp">Mot de passe</label><input id="a-mdp" type="password" formControlName="mot_de_passe" autocomplete="current-password" /></div>
        @if (erreur()) { <div class="alert alert-err" role="alert">{{ erreur() }}</div> }
        <button class="btn btn-plate" type="submit" [disabled]="occupe()">{{ occupe() ? 'Connexion…' : 'Se connecter' }}</button>
        @if (stock.modeDemo()) {
          <p class="demo-note">Mode démonstration : <strong>{{ demo.admin.email }}</strong> / <strong>{{ demo.admin.mot_de_passe }}</strong></p>
        }
      </form>
    </div>
  `,
  styles: `
    .auth { padding-block: 56px 72px; display: grid; place-items: center; }
    .card-auth { width: 100%; max-width: 420px; background: var(--surface); border: 1px solid var(--line); border-top: 4px solid var(--plate); border-radius: var(--r); padding: 24px; display: grid; gap: 14px; }
    h1 { font-size: 2rem; text-transform: uppercase; }
    p { margin: 0; }
  `,
})
export class AdminConnexion {
  readonly retour = input<string>();
  protected stock = inject(VehiculeService);
  private auth = inject(AuthService);
  private router = inject(Router);
  protected demo = COMPTES_DEMO;
  protected erreur = signal('');
  protected occupe = signal(false);
  protected form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    mot_de_passe: ['', Validators.required],
  });

  async valider() {
    if (this.form.invalid) return this.erreur.set('Indiquez votre e-mail et votre mot de passe.');
    this.erreur.set('');
    this.occupe.set(true);
    try {
      const v = this.form.getRawValue();
      const u = await this.auth.connexion(v.email, v.mot_de_passe);
      if (u.role !== 'admin') {
        this.auth.deconnexion();
        throw new Error("Ce compte n'a pas accès à l'administration.");
      }
      this.router.navigateByUrl(this.retour() || '/admin');
    } catch (e) {
      this.erreur.set(messageErreur(e));
    } finally {
      this.occupe.set(false);
    }
  }
}
