import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService, COMPTES_DEMO, messageErreur } from '../../core/auth.service';
import { VehiculeService } from '../../core/vehicule.service';

/** Connexion et inscription de l'espace client. */
@Component({
  selector: 'app-connexion',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="wrap auth">
      <div class="card-auth">
        <div class="seg" role="tablist" aria-label="Connexion ou inscription">
          <button type="button" role="tab" [attr.aria-selected]="mode() === 'connexion'" [attr.aria-pressed]="mode() === 'connexion'" (click)="mode.set('connexion'); erreur.set('')">Se connecter</button>
          <button type="button" role="tab" [attr.aria-selected]="mode() === 'inscription'" [attr.aria-pressed]="mode() === 'inscription'" (click)="mode.set('inscription'); erreur.set('')">Créer un compte</button>
        </div>

        @if (mode() === 'connexion') {
          <form [formGroup]="cx" (ngSubmit)="seConnecter()" novalidate>
            <h1>Mon espace client</h1>
            <p class="muted">Retrouvez vos favoris et le suivi de vos demandes.</p>
            <div class="field"><label for="cx-email">E-mail</label><input id="cx-email" type="email" formControlName="email" autocomplete="email" /></div>
            <div class="field"><label for="cx-mdp">Mot de passe</label><input id="cx-mdp" type="password" formControlName="mot_de_passe" autocomplete="current-password" /></div>
            @if (erreur()) { <div class="alert alert-err" role="alert">{{ erreur() }}</div> }
            <button class="btn btn-primary" type="submit" [disabled]="occupe()">{{ occupe() ? 'Connexion…' : 'Se connecter' }}</button>
          </form>
        } @else {
          <form [formGroup]="ins" (ngSubmit)="sInscrire()" novalidate>
            <h1>Créer un compte</h1>
            <div class="row2">
              <div class="field"><label for="i-prenom">Prénom *</label><input id="i-prenom" type="text" formControlName="prenom" autocomplete="given-name" /></div>
              <div class="field"><label for="i-nom">Nom *</label><input id="i-nom" type="text" formControlName="nom" autocomplete="family-name" /></div>
            </div>
            <div class="field"><label for="i-email">E-mail *</label><input id="i-email" type="email" formControlName="email" autocomplete="email" /></div>
            <div class="field"><label for="i-tel">Téléphone</label><input id="i-tel" type="tel" formControlName="telephone" autocomplete="tel" placeholder="06 12 34 56 78" /></div>
            <div class="field"><label for="i-mdp">Mot de passe * (10 caractères minimum)</label><input id="i-mdp" type="password" formControlName="mot_de_passe" autocomplete="new-password" /></div>
            <label class="consent"><input type="checkbox" formControlName="cgu" /> <span>J'accepte la politique de confidentialité. *</span></label>
            @if (erreur()) { <div class="alert alert-err" role="alert">{{ erreur() }}</div> }
            <button class="btn btn-primary" type="submit" [disabled]="occupe()">{{ occupe() ? 'Création…' : 'Créer mon compte' }}</button>
          </form>
        }

        @if (stock.modeDemo()) {
          <p class="demo-note">Mode démonstration : compte client <strong>{{ demo.client.email }}</strong> / <strong>{{ demo.client.mot_de_passe }}</strong>.</p>
        }
        <p class="muted small">Vous êtes du garage ? <a routerLink="/admin/connexion">Accès administration</a></p>
      </div>
    </div>
  `,
  styles: `
    .auth { padding-block: 40px 64px; display: grid; place-items: center; }
    .card-auth { width: 100%; max-width: 460px; background: var(--surface); border: 1px solid var(--line); border-radius: var(--r); padding: 24px; display: grid; gap: 18px; }
    form { display: grid; gap: 14px; }
    h1 { font-size: 2rem; text-transform: uppercase; }
    p { margin: 0; }
    .small { font-size: .88rem; text-align: center; }
  `,
})
export class Connexion {
  readonly retour = input<string>();
  protected stock = inject(VehiculeService);
  private auth = inject(AuthService);
  private router = inject(Router);
  private fb = inject(NonNullableFormBuilder);
  protected demo = COMPTES_DEMO;

  protected mode = signal<'connexion' | 'inscription'>('connexion');
  protected occupe = signal(false);
  protected erreur = signal('');

  protected cx = this.fb.group({ email: ['', [Validators.required, Validators.email]], mot_de_passe: ['', Validators.required] });
  protected ins = this.fb.group({
    prenom: ['', Validators.required],
    nom: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    telephone: [''],
    mot_de_passe: ['', [Validators.required, Validators.minLength(10)]],
    cgu: [false, Validators.requiredTrue],
  });

  async seConnecter() {
    this.cx.markAllAsTouched();
    if (this.cx.invalid) return this.erreur.set('Indiquez votre e-mail et votre mot de passe.');
    await this.lancer(async () => {
      const v = this.cx.getRawValue();
      const u = await this.auth.connexion(v.email, v.mot_de_passe);
      this.router.navigateByUrl(this.retour() || (u.role === 'admin' ? '/admin' : '/compte'));
    });
  }

  async sInscrire() {
    this.ins.markAllAsTouched();
    if (this.ins.invalid) return this.erreur.set('Complétez les champs obligatoires (mot de passe de 10 caractères minimum).');
    await this.lancer(async () => {
      const { cgu, ...d } = this.ins.getRawValue();
      await this.auth.inscription({ ...d, consentement: cgu });
      this.router.navigateByUrl(this.retour() || '/compte');
    });
  }

  private async lancer(fn: () => Promise<void>) {
    this.erreur.set('');
    this.occupe.set(true);
    try {
      await fn();
    } catch (e) {
      this.erreur.set(messageErreur(e));
    } finally {
      this.occupe.set(false);
    }
  }
}
