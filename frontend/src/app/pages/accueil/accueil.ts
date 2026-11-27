import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { VehiculeService } from '../../core/vehicule.service';
import { VehiculeCarte } from '../../shared/vehicule-carte';

const LOGOS = new Set(['alfaromeo', 'audi', 'bmw', 'citroen', 'dacia', 'dsautomobiles', 'fiat', 'ford', 'hyundai', 'jeep', 'kia', 'mercedes', 'mg', 'mini', 'nissan', 'opel', 'peugeot', 'renault', 'seat', 'skoda', 'tesla', 'toyota', 'volkswagen', 'volvo']);
const cle = (m: string) => m.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '');

@Component({
  selector: 'app-accueil',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, VehiculeCarte],
  templateUrl: './accueil.html',
  styleUrl: './accueil.css',
})
export class Accueil {
  protected stock = inject(VehiculeService);
  private router = inject(Router);

  protected etat = signal<'tous' | 'neuf' | 'occasion'>('tous');
  protected marque = '';
  protected energie = '';
  protected budget = '';

  protected vedettes = computed(() => {
    const v = this.stock.vehicules();
    const mis = v.filter((x) => x.mis_en_avant);
    return (mis.length >= 4 ? mis : [...v].sort((a, b) => b.annee - a.annee || b.id - a.id)).slice(0, 4);
  });
  protected nbNeufs = computed(() => this.stock.vehicules().filter((v) => v.etat === 'neuf').length);
  protected nbOcc = computed(() => this.stock.vehicules().filter((v) => v.etat === 'occasion').length);
  protected logos = computed(() =>
    this.stock.marques().map((m) => ({ m, k: cle(m) })).filter((x) => LOGOS.has(x.k)),
  );

  rechercher() {
    const q: Record<string, string> = {};
    if (this.etat() !== 'tous') q['etat'] = this.etat();
    if (this.marque) q['marque'] = this.marque;
    if (this.energie) q['energie'] = this.energie;
    if (this.budget) q['prix_max'] = this.budget;
    this.router.navigate(['/catalogue'], { queryParams: q });
  }
}
