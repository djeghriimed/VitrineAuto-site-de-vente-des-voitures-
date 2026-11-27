import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Entete } from './layout/entete';
import { Pied } from './layout/pied';
import { VehiculeService } from './core/vehicule.service';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, Entete, Pied],
  template: `
    <app-entete />
    <main id="contenu" tabindex="-1"><router-outlet /></main>
    <app-pied />
  `,
  styles: `:host { display: flex; flex-direction: column; min-height: 100vh; } main { flex: 1; outline: none; }`,
})
export class App {
  constructor() {
    inject(VehiculeService).charger();
  }
}
