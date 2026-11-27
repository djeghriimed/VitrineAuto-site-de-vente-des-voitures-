import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService, COMPTES_DEMO } from './auth.service';
import { VehiculeService } from './vehicule.service';

/** Sans API PHP, le site doit basculer en mode démo et accepter les comptes de démonstration. */
describe('Mode démo (API indisponible)', () => {
  let http: HttpTestingController;
  let stock: VehiculeService;
  let auth: AuthService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    http = TestBed.inject(HttpTestingController);
    stock = TestBed.inject(VehiculeService);
    auth = TestBed.inject(AuthService);
  });

  async function apiEnPanne() {
    const p = stock.charger();
    http.expectOne((r) => r.url === '/api/vehicules').error(new ProgressEvent('error'));
    await p;
  }

  it('charge le stock d’exemple quand l’API ne répond pas', async () => {
    await apiEnPanne();
    expect(stock.modeDemo()).toBe(true);
    expect(stock.vehicules().length).toBe(14);
    expect(stock.marques()).toContain('Peugeot');
  });

  it('connecte l’administrateur démo', async () => {
    await apiEnPanne();
    const u = await auth.connexion(COMPTES_DEMO.admin.email, COMPTES_DEMO.admin.mot_de_passe);
    expect(u.role).toBe('admin');
    expect(auth.estAdmin()).toBe(true);
  });

  it('connecte le client démo puis le déconnecte', async () => {
    await apiEnPanne();
    const u = await auth.connexion(COMPTES_DEMO.client.email, COMPTES_DEMO.client.mot_de_passe);
    expect(u.role).toBe('client');
    auth.deconnexion();
    expect(auth.estConnecte()).toBe(false);
  });

  it('refuse un mauvais mot de passe', async () => {
    await apiEnPanne();
    await expect(auth.connexion(COMPTES_DEMO.admin.email, 'faux')).rejects.toThrow();
  });

  it('utilise l’API quand elle répond', async () => {
    const p = stock.charger();
    http.expectOne((r) => r.url === '/api/vehicules').flush({ data: [{ id: 1, marque: 'Kia', modele: 'Niro', prix: 41990 }], total: 1, page: 1, par_page: 100, pages: 1 });
    await p;
    expect(stock.modeDemo()).toBe(false);
    expect(stock.vehicules().map((v) => v.modele)).toEqual(['Niro']);
  });
});
