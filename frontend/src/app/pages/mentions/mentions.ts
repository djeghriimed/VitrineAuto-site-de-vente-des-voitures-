import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SITE } from '../../core/config';

/** Crédits des photos (repris de images/SOURCES.md). Toutes les photos ont été recadrées et redimensionnées. */
const PHOTOS = [
  { fichier: 'peugeot-208-1.jpg', vehicule: 'Peugeot 208', auteur: 'Alexander Migl', original: 'Peugeot 208 B facelift DSC 7227.jpg', lien: 'https://commons.wikimedia.org/wiki/File:Peugeot_208_B_facelift_DSC_7227.jpg' },
  { fichier: 'renault-clio-1.jpg', vehicule: 'Renault Clio', auteur: 'Alexander Migl', original: 'Renault Clio V 1X7A0392.jpg', lien: 'https://commons.wikimedia.org/wiki/File:Renault_Clio_V_1X7A0392.jpg' },
  { fichier: 'dacia-sandero-1.jpg', vehicule: 'Dacia Sandero', auteur: 'Alexander Migl', original: 'Dacia Sandero III 1X7A0329.jpg', lien: 'https://commons.wikimedia.org/wiki/File:Dacia_Sandero_III_1X7A0329.jpg' },
  { fichier: 'citroen-c3-1.jpg', vehicule: 'Citroën C3', auteur: 'Alexander Migl', original: '2020 Citroën C3 (3rd generation) DSC 7374.jpg', lien: 'https://commons.wikimedia.org/wiki/File:2020_Citro%C3%ABn_C3_(3rd_generation)_DSC_7374.jpg' },
  { fichier: 'volkswagen-golf-1.jpg', vehicule: 'Volkswagen Golf', auteur: 'Alexander Migl', original: 'Volkswagen Golf VIII R Variant 1X7A0413.jpg', lien: 'https://commons.wikimedia.org/wiki/File:Volkswagen_Golf_VIII_R_Variant_1X7A0413.jpg' },
  { fichier: 'tesla-model-3-1.jpg', vehicule: 'Tesla Model 3', auteur: 'Alexander-93', original: 'Tesla Model 3 (2023) Autofrühling Ulm IMG 9282.jpg', lien: 'https://commons.wikimedia.org/wiki/File:Tesla_Model_3_(2023)_Autofr%C3%BChling_Ulm_IMG_9282.jpg' },
  { fichier: 'renault-megane-e-tech-1.jpg', vehicule: 'Renault Mégane E-Tech', auteur: 'Alexander Migl', original: 'Renault Megane E-Tech IAA 2021 1X7A0073.jpg', lien: 'https://commons.wikimedia.org/wiki/File:Renault_Megane_E-Tech_IAA_2021_1X7A0073.jpg' },
  { fichier: 'peugeot-3008-1.jpg', vehicule: 'Peugeot 3008', auteur: 'Alexander Migl', original: 'Peugeot 3008 C DSC 8318.jpg', lien: 'https://commons.wikimedia.org/wiki/File:Peugeot_3008_C_DSC_8318.jpg' },
];

@Component({
  selector: 'app-mentions',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
  template: `
    <div class="wrap page">
      <h1 class="page-title">Mentions légales et crédits</h1>

      <section>
        <h2>Projet de démonstration</h2>
        <p>
          Ce site est un <strong>projet de démonstration réalisé dans un cadre de portfolio</strong>, sans but commercial.
          Aucun véhicule n'est réellement à vendre et aucune transaction n'est possible.
        </p>
        <p>
          Le garage « {{ site.nom }} », son adresse, son téléphone, son adresse e-mail, les annonces, les prix,
          les avis clients et les personnes citées dans les exemples sont <strong>entièrement fictifs</strong>.
          Toute ressemblance avec une entreprise ou une personne existante serait fortuite.
        </p>
      </section>

      <section>
        <h2>Marques et logos</h2>
        <p>
          Les noms de marques, de modèles et les logos des constructeurs (Peugeot, Renault, Citroën, Volkswagen, Tesla, etc.)
          sont des <strong>marques déposées appartenant à leurs propriétaires respectifs</strong>. Ils sont utilisés ici
          uniquement pour identifier les véhicules présentés.
        </p>
        <p>
          Ce site <strong>n'est ni affilié, ni sponsorisé, ni approuvé</strong> par l'un de ces constructeurs ou par
          leurs réseaux de distribution.
        </p>
        <p class="muted">
          Fichiers SVG des logos : <a href="https://simpleicons.org" target="_blank" rel="noopener">Simple Icons</a>,
          licence <a href="https://creativecommons.org/publicdomain/zero/1.0/deed.fr" target="_blank" rel="noopener">CC0 1.0</a>.
          Cette licence couvre les fichiers, pas les droits de marque.
        </p>
      </section>

      <section>
        <h2>Crédits photos</h2>
        <p>
          Les photos de véhicules proviennent de <a href="https://commons.wikimedia.org" target="_blank" rel="noopener">Wikimedia Commons</a>
          et sont publiées sous licence
          <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.fr" target="_blank" rel="noopener">Creative Commons BY-SA 4.0</a>.
          Elles ont été <strong>recadrées et redimensionnées</strong> ; ces versions modifiées sont partagées sous la même licence.
        </p>
        <div class="table-scroll">
          <table>
            <thead><tr><th>Véhicule</th><th>Auteur</th><th>Fichier original</th><th>Licence</th></tr></thead>
            <tbody>
              @for (p of photos; track p.fichier) {
                <tr>
                  <td>{{ p.vehicule }}</td>
                  <td>{{ p.auteur }}</td>
                  <td><a [href]="p.lien" target="_blank" rel="noopener">{{ p.original }}</a></td>
                  <td><a href="https://creativecommons.org/licenses/by-sa/4.0/deed.fr" target="_blank" rel="noopener">CC BY-SA 4.0</a></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <p class="muted">Les autres visuels (illustrations de voitures en SVG, icônes, mise en page) ont été créés pour ce projet.</p>
      </section>

      <section>
        <h2>Données personnelles</h2>
        <p>
          En mode démonstration, les informations saisies (formulaires, compte, favoris) restent dans votre navigateur
          ou dans la base de données locale du projet. Elles ne sont transmises à aucun tiers. N'y saisissez pas de vraies données.
        </p>
      </section>

      <section>
        <h2>Signaler un problème</h2>
        <p>
          Si vous êtes titulaire de droits sur un contenu présent sur ce site et souhaitez qu'il soit retiré ou que le crédit
          soit corrigé, ouvrez un ticket (« issue ») sur le dépôt du projet : le contenu sera retiré ou corrigé rapidement.
        </p>
      </section>

      <p class="muted note">Cette page est une information sur le projet et ne constitue pas un avis juridique.</p>
      <a class="btn btn-primary" routerLink="/">Retour à l'accueil</a>
    </div>
  `,
  styles: `
    .page { padding-block: 40px 64px; max-width: 900px; }
    section { margin-block: 28px; }
    h2 { font-size: 1.3rem; text-transform: uppercase; margin-bottom: 10px; }
    p { line-height: 1.6; margin-block: 0 10px; }
    .table-scroll { overflow-x: auto; margin-block: 12px; }
    table { width: 100%; border-collapse: collapse; font-size: .92rem; }
    th, td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--line); vertical-align: top; }
    th { color: var(--fg); }
    td a { word-break: break-word; }
    .note { margin-top: 32px; font-size: .88rem; }
  `,
})
export class Mentions {
  protected site = SITE;
  protected photos = PHOTOS;
}
