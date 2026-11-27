import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { SITE } from '../../core/config';
import { EurPipe, KmPipe } from '../../core/format';
import { FavorisService } from '../../core/favoris.service';
import { mensualite, titre, Vehicule } from '../../core/vehicule';
import { VehiculeService } from '../../core/vehicule.service';
import { VehiculeCarte } from '../../shared/vehicule-carte';
import { VoitureIllustration } from '../../shared/voiture-illustration';

const CRITAIR_COL: Record<number, string> = { 0: '#1d9b4a', 1: '#7b3fa0', 2: '#e1a800', 3: '#e46a1b', 4: '#7a4a2a', 5: '#5b5b5b' };

@Component({
  selector: 'app-fiche',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, EurPipe, KmPipe, VoitureIllustration, VehiculeCarte],
  templateUrl: './fiche.html',
  styleUrl: './fiche.css',
})
export class Fiche {
  /** Paramètre de route :id (id numérique ou slug). */
  readonly id = input.required<string>();

  protected stock = inject(VehiculeService);
  protected favoris = inject(FavorisService);
  private title = inject(Title);
  protected site = SITE;
  protected titre = titre;
  protected critairCol = CRITAIR_COL;

  protected v = computed<Vehicule | undefined>(() =>
    this.stock.vehicules().find((x) => String(x.id) === this.id() || x.slug === this.id()),
  );
  protected photo = signal(0);
  protected apport = signal(0);
  protected duree = signal(SITE.credit.mois);

  protected credit = computed(() => {
    const v = this.v();
    if (!v) return null;
    const capital = Math.max(0, v.prix - this.apport());
    const m = mensualite(capital, this.duree(), SITE.credit.taeg);
    return { mensuel: Math.round(m), total: Math.round(m * this.duree()), capital };
  });

  protected similaires = computed(() => {
    const v = this.v();
    if (!v) return [];
    return this.stock
      .vehicules()
      .filter((x) => x.id !== v.id && (x.forme === v.forme || x.marque === v.marque))
      .sort((a, b) => Math.abs(a.prix - v.prix) - Math.abs(b.prix - v.prix))
      .slice(0, 3);
  });

  constructor() {
    effect(() => {
      const v = this.v();
      if (v) this.title.setTitle(`${titre(v)} ${v.version} · ${v.etat === 'neuf' ? 'Neuf' : 'Occasion'} · ${SITE.nom}`);
    });
    effect(() => {
      this.id();
      this.photo.set(0);
      this.apport.set(0);
    });
  }

  protected garantie(mois?: number) {
    if (!mois) return '—';
    return mois >= 24 && mois % 12 === 0 ? `${mois / 12} ans` : `${mois} mois`;
  }

  protected photoSuiv(n: number) {
    const l = this.v()?.photos.length ?? 0;
    if (l) this.photo.set((this.photo() + n + l) % l);
  }

  protected async partager() {
    const v = this.v();
    if (!v) return;
    const data = { title: `${titre(v)} – ${SITE.nom}`, url: location.href };
    try {
      if (navigator.share) await navigator.share(data);
      else await navigator.clipboard.writeText(location.href);
    } catch {}
  }
}
