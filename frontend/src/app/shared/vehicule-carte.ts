import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { FavorisService } from '../core/favoris.service';
import { RouterLink } from '@angular/router';
import { Vehicule, titre } from '../core/vehicule';
import { EurPipe, KmPipe } from '../core/format';
import { VoitureIllustration } from './voiture-illustration';

@Component({
  selector: 'app-vehicule-carte',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, EurPipe, KmPipe, VoitureIllustration],
  template: `
    @let v = vehicule();
    @let fav = favoris.ids().has(v.id);
    <button type="button" class="fav" [attr.aria-pressed]="fav" (click)="favoris.basculer(v.id)"
      [attr.aria-label]="(fav ? 'Retirer des favoris : ' : 'Ajouter aux favoris : ') + titre(v)">
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.4h2c.7-1.2 2.2-2.4 4.3-2.4 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z" [attr.fill]="fav ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="1.8"/></svg>
    </button>
    <a class="card" [routerLink]="['/vehicule', v.id]">
      <div class="pic" [class.photo]="v.photos.length">
        @if (v.photos.length) {
          <img [src]="v.photos[0]" [alt]="titre(v) + ' ' + v.version" loading="lazy" />
        } @else {
          <app-voiture-illustration [forme]="v.forme" [couleur]="v.couleur" [libelle]="titre(v)" />
        }
        <span class="badge" [class.neuf]="v.etat === 'neuf'" [class.occ]="v.etat !== 'neuf'">
          {{ v.etat === 'neuf' ? 'Neuf' : 'Occasion' }}
        </span>
      </div>
      <div class="body">
        <h3>{{ titre(v) }}</h3>
        <div class="ver">{{ v.version }}</div>
        <div class="chips num">
          <span class="chip">{{ v.annee }}</span>
          <span class="chip">{{ v.km | km }}</span>
          <span class="chip">{{ v.energie }}</span>
          <span class="chip">{{ v.boite }}</span>
        </div>
        <div class="price num">{{ v.prix | eur }} <small>TTC</small></div>
      </div>
    </a>
  `,
  styles: `
    :host { display: block; position: relative; }
    .fav { position: absolute; top: 8px; right: 8px; z-index: 2; width: 40px; height: 40px; border-radius: 50%; border: 0; display: grid; place-items: center;
      background: color-mix(in srgb, var(--surface) 90%, transparent); color: var(--fg); cursor: pointer; box-shadow: 0 2px 8px rgba(0,0,0,.12); }
    .fav[aria-pressed="true"] { color: #d6336c; }
  `,
})
export class VehiculeCarte {
  readonly vehicule = input.required<Vehicule>();
  protected favoris = inject(FavorisService);
  protected titre = titre;
}
