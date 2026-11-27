import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AdminService, REFERENTIEL_DEFAUT, Referentiel } from '../../core/admin.service';
import { messageErreur } from '../../core/auth.service';
import { titre, Vehicule } from '../../core/vehicule';
import { VehiculeService } from '../../core/vehicule.service';

const LIB_FORME: Record<string, string> = { suv: 'SUV', coupe: 'Coupé' };
const AN = new Date().getFullYear();

/** Ajout / modification d'une annonce, avec photos et pré-remplissage par n° VIN. */
@Component({
  selector: 'app-vehicule-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './vehicule-form.html',
  styles: `
    .head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-bottom: 18px; }
    .cols { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: 20px; align-items: start; }
    .box { display: grid; gap: 14px; }
    .box + .box { margin-top: 20px; }
    h2 { font-size: 1.3rem; text-transform: uppercase; }
    .row3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
    .vin { display: grid; grid-template-columns: 1fr auto; gap: 8px; align-items: end; }
    .hint { font-size: .82rem; color: var(--muted); margin: 0; }
    .photos { display: grid; grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap: 10px; }
    .photo { position: relative; aspect-ratio: 4/3; border-radius: 6px; overflow: hidden; background: var(--chip); }
    .photo img { width: 100%; height: 100%; object-fit: cover; }
    .photo button { position: absolute; top: 4px; right: 4px; width: 30px; height: 30px; border-radius: 50%; border: 0; background: rgba(0,0,0,.65); color: #fff; cursor: pointer; }
    .photo .une { position: absolute; left: 4px; bottom: 4px; font-size: .7rem; background: var(--accent); color: var(--accent-fg); padding: 1px 6px; border-radius: 3px; font-weight: 700; }
    .drop { border: 2px dashed var(--line); border-radius: 8px; padding: 16px; text-align: center; cursor: pointer; display: block; }
    .drop:hover, .drop.over { border-color: var(--plate); }
    .drop input { display: none; }
    .url { display: grid; grid-template-columns: 1fr auto; gap: 8px; }
    .actions { display: flex; gap: 10px; flex-wrap: wrap; position: sticky; bottom: 0; background: var(--bg); padding: 14px 0; margin-top: 20px; border-top: 1px solid var(--line); }
    .checkline { display: flex; gap: 8px; align-items: center; }
    @media (max-width: 960px) { .cols { grid-template-columns: 1fr; } }
    @media (max-width: 560px) { .row3 { grid-template-columns: 1fr 1fr; } }
  `,
})
export class VehiculeForm {
  /** :id de la route, absent pour « nouveau ». */
  readonly id = input<string>();

  private stock = inject(VehiculeService);
  protected admin = inject(AdminService);
  private router = inject(Router);
  private fb = inject(NonNullableFormBuilder);
  protected titre = titre;
  protected libForme = (f: string) => LIB_FORME[f] ?? f.charAt(0).toUpperCase() + f.slice(1);
  protected ref = signal<Referentiel>(REFERENTIEL_DEFAUT);
  protected modeDemo = this.stock.modeDemo;

  protected vehicule = signal<Vehicule | null>(null);
  protected modelesConnus = signal<string[]>([]);
  protected occupe = signal(false);
  protected message = signal<{ ok: boolean; texte: string } | null>(null);
  protected vinInfo = signal('');
  protected survol = signal(false);

  protected form = this.fb.group({
    etat: this.fb.control<'neuf' | 'occasion'>('occasion'),
    statut: ['disponible'],
    marque: ['', Validators.required],
    modele: ['', Validators.required],
    version: [''],
    annee: [AN, [Validators.required, Validators.min(1950), Validators.max(AN + 1)]],
    km: [0, [Validators.required, Validators.min(0)]],
    prix: [0, [Validators.required, Validators.min(1)]],
    energie: ['Essence', Validators.required],
    boite: ['Manuelle', Validators.required],
    puissance_ch: this.fb.control<number | null>(null),
    cv: this.fb.control<number | null>(null),
    critair: this.fb.control<string>('1'),
    portes: this.fb.control<number | null>(5),
    places: this.fb.control<number | null>(5),
    couleur: [''],
    forme: ['citadine'],
    garantie: this.fb.control<number | null>(12),
    description: [''],
    equipements: [''],
    mis_en_avant: [false],
    vin: [''],
  });

  constructor() {
    const msg = this.router.currentNavigation()?.extras.state?.['message'];
    if (msg) this.message.set({ ok: true, texte: msg });
    this.admin.referentiel().then((r) => this.ref.set(r));
    effect(() => {
      const id = this.id();
      if (id) this.charger(+id);
    });
  }

  private async charger(id: number) {
    const v = (await this.stock.listeAdmin()).find((x) => x.id === id);
    if (!v) {
      this.message.set({ ok: false, texte: 'Véhicule introuvable.' });
      return;
    }
    this.vehicule.set(v);
    this.form.patchValue({
      ...v,
      statut: v.statut ?? 'disponible',
      version: v.version ?? '',
      couleur: v.couleur ?? '',
      forme: v.forme || 'citadine',
      description: v.description ?? '',
      critair: v.critair == null ? '' : String(v.critair),
      equipements: v.equipements.join('\n'),
      mis_en_avant: !!v.mis_en_avant,
    } as any);
  }

  async chercherModeles() {
    this.modelesConnus.set(await this.admin.modeles(this.form.controls.marque.value.trim()));
  }

  async decoderVin() {
    const vin = this.form.controls.vin.value.trim();
    if (vin.length !== 17) return this.vinInfo.set('Le numéro VIN compte 17 caractères (case E de la carte grise).');
    this.vinInfo.set('Recherche…');
    try {
      const r = await this.admin.decoderVin(vin);
      const patch: Record<string, unknown> = {};
      for (const k of ['marque', 'modele', 'annee', 'energie', 'puissance_ch', 'portes'] as const) if (r[k] != null) patch[k] = r[k];
      this.form.patchValue(patch);
      this.vinInfo.set(`${Object.keys(patch).length} champ(s) pré-rempli(s). ${r.remarque ?? ''}`);
    } catch (e) {
      this.vinInfo.set(messageErreur(e, 'Décodage impossible pour ce numéro.'));
    }
  }

  async enregistrer() {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.message.set({ ok: false, texte: 'Complétez les champs obligatoires (marque, modèle, année, kilométrage, prix).' });
      return;
    }
    const { vin, equipements, critair, ...f } = this.form.getRawValue();
    const corps = {
      ...f,
      id: this.vehicule()?.id,
      critair: critair === '' ? null : +critair,
      equipements: equipements.split('\n').map((x) => x.trim()).filter(Boolean),
      photos: this.vehicule()?.photos ?? [],
    };
    this.occupe.set(true);
    try {
      const creation = !corps.id;
      const v = await this.stock.enregistrer(corps as unknown as Partial<Vehicule>);
      this.vehicule.set(v);
      const texte = creation ? 'Annonce créée. Vous pouvez maintenant ajouter des photos.' : 'Modifications enregistrées.';
      this.message.set({ ok: true, texte });
      if (creation) this.router.navigate(['/admin/vehicules', v.id], { replaceUrl: true, state: { message: texte } });
    } catch (e) {
      this.message.set({ ok: false, texte: messageErreur(e) });
    } finally {
      this.occupe.set(false);
    }
  }

  async envoyerPhotos(fichiers: FileList | null) {
    const v = this.vehicule();
    if (!v || !fichiers?.length) return;
    this.occupe.set(true);
    try {
      for (const f of Array.from(fichiers)) {
        if (!/^image\/(jpeg|png|webp)$/.test(f.type)) throw new Error(`${f.name} : format accepté JPEG, PNG ou WebP.`);
        if (f.size > 8 * 1024 * 1024) throw new Error(`${f.name} dépasse 8 Mo.`);
        this.vehicule.set(await this.stock.ajouterPhoto(v.id, f));
      }
      this.message.set({ ok: true, texte: 'Photo(s) ajoutée(s).' });
    } catch (e) {
      this.message.set({ ok: false, texte: messageErreur(e) });
    } finally {
      this.occupe.set(false);
    }
  }

  async ajouterUrl(input: HTMLInputElement) {
    const v = this.vehicule();
    const url = input.value.trim();
    if (!v || !url) return;
    try {
      this.vehicule.set(await this.stock.enregistrer({ id: v.id, photos: [...v.photos, url] } as Partial<Vehicule>));
      input.value = '';
    } catch (e) {
      this.message.set({ ok: false, texte: messageErreur(e) });
    }
  }

  async retirerPhoto(i: number) {
    const v = this.vehicule();
    if (!v || !confirm('Retirer cette photo ?')) return;
    try {
      this.vehicule.set(await this.stock.retirerPhoto(v.id, i));
    } catch (e) {
      this.message.set({ ok: false, texte: messageErreur(e) });
    }
  }

  async supprimer() {
    const v = this.vehicule();
    if (!v || !confirm(`Supprimer définitivement l'annonce ${titre(v)} ?`)) return;
    await this.stock.supprimer(v.id);
    this.router.navigateByUrl('/admin/vehicules');
  }

  protected invalide(n: keyof typeof this.form.controls) {
    const c = this.form.controls[n];
    return c.invalid && c.touched;
  }
}
