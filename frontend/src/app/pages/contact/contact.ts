import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService, messageErreur } from '../../core/auth.service';
import { SITE } from '../../core/config';
import { DemandesService, LIBELLE_TYPE, TypeDemande } from '../../core/demandes.service';
import { EurPipe } from '../../core/format';
import { titre } from '../../core/vehicule';
import { VehiculeService } from '../../core/vehicule.service';

/** Téléphone français : 0X XX XX XX XX ou +33 X XX XX XX XX (espaces, points, tirets tolérés). */
const TEL_FR = /^(?:\+33\s?|0)[1-9](?:[\s.\-]?\d{2}){4}$/;

@Component({
  selector: 'app-contact',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, EurPipe],
  templateUrl: './contact.html',
  styleUrl: './contact.css',
})
export class Contact {
  /** Paramètres d'URL : ?type=essai&vehicule=3 */
  readonly type = input<string>();
  readonly vehicule = input<string>();

  protected stock = inject(VehiculeService);
  protected auth = inject(AuthService);
  private demandes = inject(DemandesService);
  private fb = inject(NonNullableFormBuilder);
  protected site = SITE;
  protected titre = titre;
  protected types = Object.entries(LIBELLE_TYPE).map(([k, l]) => ({ k: k as TypeDemande, l: k === 'info' ? 'Renseignement' : l.replace("Demande d'", '').replace('Estimation de r', 'R') }));

  protected form = this.fb.group({
    type: this.fb.control<TypeDemande>('essai'),
    vehicule_id: this.fb.control<string>(''),
    prenom: [''],
    nom: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    telephone: ['', [Validators.required, Validators.pattern(TEL_FR)]],
    date_essai: [''],
    message: ['', Validators.maxLength(2000)],
    consentement: [false, Validators.requiredTrue],
  });

  protected envoi = signal<'idle' | 'envoi' | 'ok' | 'erreur'>('idle');
  protected erreur = signal('');
  protected recap = signal('');
  protected typeCourant = signal<TypeDemande>('essai');
  protected demain = new Date(Date.now() + 86400e3).toISOString().slice(0, 10);
  protected disponibles = computed(() => this.stock.vehicules().filter((v) => !v.statut || v.statut !== 'vendu'));

  constructor() {
    effect(() => {
      const t = this.type();
      if (t && t in LIBELLE_TYPE) this.choisirType(t as TypeDemande);
      const v = this.vehicule();
      if (v) this.form.controls.vehicule_id.setValue(v);
    });
    effect(() => {
      const u = this.auth.utilisateur();
      if (u && !this.form.dirty) this.form.patchValue({ prenom: u.prenom, nom: u.nom, email: u.email, telephone: u.telephone ?? '' });
    });
  }

  choisirType(t: TypeDemande) {
    this.form.controls.type.setValue(t);
    this.typeCourant.set(t);
    // L'API exige une date pour une demande d'essai.
    const d = this.form.controls.date_essai;
    d.setValidators(t === 'essai' ? Validators.required : null);
    d.updateValueAndValidity();
  }

  async envoyer() {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.erreur.set('Vérifiez les champs signalés en rouge.');
      return;
    }
    this.erreur.set('');
    this.envoi.set('envoi');
    const f = this.form.getRawValue();
    try {
      await this.demandes.envoyer({
        ...f,
        prenom: f.prenom.trim(),
        nom: f.nom.trim(),
        email: f.email.trim(),
        telephone: f.telephone.trim(),
        message: f.message.trim(),
        vehicule_id: f.vehicule_id ? +f.vehicule_id : null,
        date_essai: f.type === 'essai' && f.date_essai ? f.date_essai : null,
      });
      const v = this.stock.vehicules().find((x) => x.id === +f.vehicule_id);
      const d = f.type === 'essai' && f.date_essai
        ? ' pour le ' + new Date(f.date_essai).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
        : '';
      this.recap.set(`${LIBELLE_TYPE[f.type]}${v ? ' – ' + titre(v) : ''}${d}. Merci ${f.prenom.trim() || f.nom.trim()}, un conseiller vous rappellera au ${f.telephone.trim()}.`);
      this.envoi.set('ok');
    } catch (e) {
      this.erreur.set(messageErreur(e, `L'envoi n'a pas abouti. Réessayez ou appelez-nous au ${SITE.telephone}.`));
      this.envoi.set('erreur');
    }
  }

  nouvelle() {
    this.form.reset();
    this.choisirType('essai');
    this.envoi.set('idle');
  }

  protected invalide(nom: keyof typeof this.form.controls) {
    const c = this.form.controls[nom];
    return c.invalid && c.touched;
  }
}
