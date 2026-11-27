import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SITE } from '../core/config';
import { VehiculeService } from '../core/vehicule.service';

@Component({
  selector: 'app-pied',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <footer>
      <div class="wrap cols">
        <div>
          <strong class="nom">{{ site.nom }}</strong>
          <p>Voitures neuves et d'occasion, révisées et garanties. Essai, reprise et financement sur place.</p>
        </div>
        <div>
          <h2>Le garage</h2>
          <p>@for (l of site.adresse; track l) {{{ l }}<br />}<a [href]="'tel:' + site.telephoneLien" class="num">{{ site.telephone }}</a></p>
        </div>
        <div>
          <h2>Raccourcis</h2>
          <ul>
            <li><a routerLink="/catalogue" [queryParams]="{ etat: 'neuf' }">Véhicules neufs</a></li>
            <li><a routerLink="/catalogue" [queryParams]="{ etat: 'occasion' }">Véhicules d'occasion</a></li>
            <li><a routerLink="/contact" [queryParams]="{ type: 'reprise' }">Faire estimer ma voiture</a></li>
          </ul>
        </div>
      </div>
      <div class="wrap legal">
        @if (stock.modeDemo()) {
          <div class="demo-note">Mode démonstration : l'API n'a pas répondu, les véhicules affichés sont des exemples.</div>
        }
        <div>Prix TTC en euros, hors frais d'immatriculation (carte grise). · <a routerLink="/mentions-legales">Mentions légales et crédits</a></div>
        <div class="avert">
          Projet de démonstration non commercial : garage, annonces et avis fictifs. Les noms et logos de marques appartiennent
          à leurs propriétaires et servent seulement à identifier les véhicules, sans aucune affiliation.
          Photos : Wikimedia Commons, CC BY-SA 4.0 (<a routerLink="/mentions-legales">auteurs et licences</a>).
        </div>
      </div>
    </footer>
  `,
  styles: `
    footer { border-top: 1px solid var(--line); background: var(--surface); color: var(--muted); font-size: .92rem; margin-top: auto; }
    .cols { display: grid; grid-template-columns: 1.4fr 1fr 1fr; gap: 28px; padding-block: 36px 20px; }
    .nom { font-family: var(--font-display); font-size: 1.4rem; text-transform: uppercase; color: var(--fg); }
    h2 { font-size: 1.1rem; text-transform: uppercase; color: var(--fg); margin-bottom: 8px; }
    ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 6px; }
    a { color: var(--fg); }
    .legal { display: grid; gap: 8px; padding-block: 16px 28px; border-top: 1px solid var(--line); font-size: .85rem; }
    .avert { font-size: .8rem; line-height: 1.5; }
    @media (max-width: 760px) { .cols { grid-template-columns: 1fr; } }
  `,
})
export class Pied {
  protected site = SITE;
  protected stock = inject(VehiculeService);
}
