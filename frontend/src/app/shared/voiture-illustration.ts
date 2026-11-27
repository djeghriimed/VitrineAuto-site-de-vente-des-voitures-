import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** Illustration vectorielle affichée quand un véhicule n'a pas encore de photo. */
const CARROSSERIE: Record<string, string> = {
  citadine: 'M30 120 L40 92 Q48 78 66 76 L96 60 Q112 50 140 50 L210 50 Q236 50 252 68 L272 86 Q300 90 306 104 L310 120 Z',
  berline: 'M20 120 L26 98 Q34 86 56 84 L104 62 Q118 54 146 54 L208 54 Q228 54 244 66 L270 84 Q308 88 318 102 L320 120 Z',
  suv: 'M22 122 L26 86 Q30 72 52 70 L88 48 Q100 40 124 40 L226 40 Q246 40 256 56 L272 78 Q304 82 312 98 L316 122 Z',
  break: 'M20 120 L26 96 Q32 84 54 82 L100 60 Q114 52 142 52 L276 52 Q290 52 296 66 L304 86 Q316 92 318 104 L320 120 Z',
};
const VITRES: Record<string, string> = {
  citadine: 'M100 66 Q114 58 138 58 L158 58 L158 82 L84 82 Z M166 58 L206 58 Q228 58 242 74 L248 82 L166 82 Z',
  berline: 'M110 68 Q122 62 146 62 L168 62 L168 84 L90 84 Z M176 62 L206 62 Q224 62 238 76 L244 84 L176 84 Z',
  suv: 'M96 54 Q106 48 126 48 L160 48 L160 76 L76 76 Z M168 48 L224 48 Q238 48 246 60 L256 76 L168 76 Z',
  break: 'M106 66 Q118 60 144 60 L170 60 L170 82 L86 82 Z M178 60 L232 60 L232 82 L178 82 Z M240 60 L274 60 Q284 60 288 70 L292 82 L240 82 Z',
};
const ALIAS: Record<string, string> = { monospace: 'suv', utilitaire: 'break', coupe: 'berline', cabriolet: 'berline' };
const TEINTES: [RegExp, string][] = [
  [/rouge fonc|bordeaux/i, '#7f1d1d'], [/rouge/i, '#c8102e'], [/bleu fonc|marine/i, '#1e3a8a'], [/bleu/i, '#2f5d9e'],
  [/turquoise|cyan/i, '#5eead4'], [/vert/i, '#3f6b5a'], [/orange/i, '#d97706'], [/jaune/i, '#eab308'],
  [/gris clair|argent/i, '#a3a9b0'], [/gris fonc|anthracite/i, '#374151'], [/gris/i, '#6b7280'],
  [/noir/i, '#1f2937'], [/blanc|nacr/i, '#eef0f3'], [/beige|sable/i, '#e7e2d8'], [/marron|brun/i, '#6b4226'],
];

@Component({
  selector: 'app-voiture-illustration',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <svg viewBox="0 0 340 150" role="img" [attr.aria-label]="'Illustration ' + libelle()">
      <ellipse cx="170" cy="134" rx="150" ry="7" fill="#000" opacity=".12" />
      <path [attr.d]="corps()" [attr.fill]="teinte()" stroke="#0003" stroke-width="1.5" />
      <path [attr.d]="vitres()" fill="#1b2431" opacity=".78" />
      <rect [attr.x]="f() === 'suv' ? 296 : 300" [attr.y]="f() === 'suv' ? 92 : 96" width="12" height="6" rx="2" fill="#fde68a" />
      <rect x="24" [attr.y]="f() === 'suv' ? 96 : 100" width="9" height="6" rx="2" fill="#ef4444" />
      <g fill="#1a1a1a"><circle cx="86" cy="120" r="20" /><circle [attr.cx]="roueAr()" cy="120" r="20" /></g>
      <g fill="#c7ccd3"><circle cx="86" cy="120" r="9" /><circle [attr.cx]="roueAr()" cy="120" r="9" /></g>
    </svg>
  `,
  styles: `:host { display: block; } svg { width: 100%; height: auto; display: block; }`,
})
export class VoitureIllustration {
  readonly forme = input<string | undefined>('');
  readonly couleur = input<string | undefined>('');
  readonly libelle = input('');

  protected f = computed(() => {
    const x = (this.forme() || '').toLowerCase();
    return CARROSSERIE[x] ? x : ALIAS[x] ?? 'berline';
  });
  protected corps = computed(() => CARROSSERIE[this.f()]);
  protected vitres = computed(() => VITRES[this.f()]);
  protected roueAr = computed(() => (this.f() === 'citadine' ? 252 : 262));
  protected teinte = computed(() => {
    const c = this.couleur() || '';
    if (/^#[0-9a-f]{3,8}$/i.test(c)) return c;
    return TEINTES.find(([re]) => re.test(c))?.[1] ?? '#8a94a3';
  });
}
