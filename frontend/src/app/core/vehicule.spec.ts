import { normaliser } from './vehicule';
import { VEHICULES_EXEMPLE } from './vehicules-exemple';

describe('normaliser (fiche venant de l’API PHP)', () => {
  it('convertit les nombres et décode les listes JSON', () => {
    const v = normaliser({
      id: '3', marque: 'Renault', modele: 'Mégane E-Tech', etat: 'occasion', annee: '2023', km: '19800', prix: '26900',
      energie: 'Électrique', boite: 'Automatique', critair: '0', mis_en_avant: '1',
      photos: '["/uploads/a.jpg"]', equipements: ['GPS'],
    });
    expect(v.id).toBe(3);
    expect(v.prix).toBe(26900);
    expect(v.critair).toBe(0);
    expect(v.mis_en_avant).toBe(true);
    expect(v.photos).toEqual(['/uploads/a.jpg']);
    expect(v.equipements).toEqual(['GPS']);
  });

  it('accepte les anciens noms de champs', () => {
    const v = normaliser({ id: 1, carburant: 'Diesel', carrosserie: 'Break', cv_fiscaux: 8, garantie_mois: 24 });
    expect(v.energie).toBe('Diesel');
    expect(v.forme).toBe('break');
    expect(v.cv).toBe(8);
    expect(v.garantie).toBe(24);
  });

  it('met les valeurs par défaut quand un champ manque', () => {
    const v = normaliser({ id: 9 });
    expect(v.etat).toBe('occasion');
    expect(v.critair).toBeNull();
    expect(v.photos).toEqual([]);
  });

  it('le stock d’exemple du mode démo est complet et valide', () => {
    const stock = VEHICULES_EXEMPLE.map(normaliser);
    expect(stock.length).toBe(14);
    expect(new Set(stock.map((v) => v.id)).size).toBe(14);
    for (const v of stock) {
      expect(v.marque && v.modele && v.prix > 0 && v.annee > 2000).toBeTruthy();
      expect(['neuf', 'occasion']).toContain(v.etat);
    }
  });
});
