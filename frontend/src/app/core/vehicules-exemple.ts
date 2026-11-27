/**
 * Stock d'EXEMPLE utilisé seulement si l'API PHP ne répond pas
 * (démo sans serveur). Les vrais véhicules viennent de GET /api/vehicules.
 */
const EQUIP: Record<string, string[]> = {
  citadine: ['Climatisation', 'Régulateur de vitesse', 'Écran tactile avec Apple CarPlay et Android Auto', 'Radar de recul', 'Bluetooth'],
  berline: ['Climatisation automatique bizone', 'Régulateur adaptatif', 'Navigation GPS', 'Caméra de recul', 'Sièges chauffants', 'Jantes alliage 17"'],
  suv: ['Climatisation automatique', 'Navigation GPS', 'Caméra de recul', 'Hayon électrique', 'Aide au maintien dans la voie', 'Jantes alliage 18"'],
  break: ['Climatisation automatique tri-zone', 'Navigation GPS', 'Barres de toit', 'Caméra de recul', 'Régulateur adaptatif', 'Hayon électrique'],
};

const base = [
  [1, 'Peugeot', '208', '1.2 PureTech 100 Allure', 'occasion', 2022, 28500, 17490, 'Essence', 'Manuelle', 100, 5, 1, 5, 'Rouge', 'citadine', 5, 12],
  [2, 'Renault', 'Clio V', 'E-Tech full hybrid 145 Techno', 'neuf', 2026, 10, 24990, 'Hybride', 'Automatique', 145, 4, 1, 5, 'Bleu', 'citadine', 5, 24],
  [3, 'Renault', 'Mégane E-Tech', 'EV60 220 ch Techno', 'occasion', 2023, 19800, 26900, 'Électrique', 'Automatique', 220, 3, 0, 5, 'Gris', 'suv', 5, 24],
  [4, 'Citroën', 'C3', 'PureTech 83 Feel', 'occasion', 2020, 61200, 10990, 'Essence', 'Manuelle', 83, 4, 1, 5, 'Blanc', 'citadine', 5, 12],
  [5, 'Toyota', 'Yaris', 'Hybride 116h Design', 'occasion', 2021, 42300, 16990, 'Hybride', 'Automatique', 116, 4, 1, 5, 'Noir', 'citadine', 5, 12],
  [6, 'Dacia', 'Sandero', 'TCe 90 Expression', 'neuf', 2026, 0, 15490, 'Essence', 'Manuelle', 90, 5, 1, 5, 'Gris clair', 'citadine', 5, 36],
  [7, 'Volkswagen', 'Golf 8', '2.0 TDI 115 Life', 'occasion', 2020, 98400, 18490, 'Diesel', 'Manuelle', 115, 6, 2, 5, 'Blanc', 'berline', 5, 12],
  [8, 'Tesla', 'Model 3', 'Propulsion', 'occasion', 2022, 51000, 27990, 'Électrique', 'Automatique', 283, 3, 0, 5, 'Rouge foncé', 'berline', 4, 24],
  [9, 'Peugeot', '3008', 'Hybrid 136 e-DCS6 Allure', 'neuf', 2026, 15, 38990, 'Hybride', 'Automatique', 136, 7, 1, 5, 'Vert', 'suv', 5, 24],
  [10, 'Renault', 'Captur', 'TCe 90 Evolution', 'occasion', 2023, 14600, 19990, 'Essence', 'Manuelle', 90, 5, 1, 5, 'Orange', 'suv', 5, 12],
  [11, 'Kia', 'Niro', 'EV 204 ch Active', 'neuf', 2026, 0, 41990, 'Électrique', 'Automatique', 204, 3, 0, 5, 'Blanc', 'suv', 5, 84],
  [12, 'BMW', 'Série 1', '118d 150 M Sport', 'occasion', 2019, 112000, 19900, 'Diesel', 'Automatique', 150, 8, 2, 5, 'Bleu foncé', 'berline', 5, 12],
  [13, 'Fiat', '500e', '42 kWh La Prima', 'occasion', 2022, 23700, 17900, 'Électrique', 'Automatique', 118, 3, 0, 4, 'Turquoise', 'citadine', 3, 12],
  [14, 'Skoda', 'Octavia Combi', '2.0 TDI 150 DSG Style', 'neuf', 2026, 5, 39490, 'Diesel', 'Automatique', 150, 8, 2, 5, 'Gris foncé', 'break', 5, 24],
] as const;

export const VEHICULES_EXEMPLE = base.map(
  ([id, marque, modele, version, etat, annee, km, prix, energie, boite, puissance_ch, cv, critair, places, couleur, forme, portes, garantie]) => ({
    id, marque, modele, version, etat, annee, km, prix, energie, boite, puissance_ch, cv, critair, places, couleur, forme, portes, garantie,
    photos: [] as string[],
    equipements: [
      ...EQUIP[forme],
      ...(energie === 'Électrique' ? ['Câble de recharge Type 2', 'Pompe à chaleur'] : []),
      ...(boite === 'Automatique' ? ['Boîte automatique'] : []),
    ],
    description:
      etat === 'neuf'
        ? `${marque} ${modele} neuve, disponible rapidement. Garantie constructeur ${garantie / 12} ans.`
        : `${marque} ${modele} de ${annee}, révisée et contrôlée par nos ateliers avant la vente. Carnet d'entretien à jour.`,
    mis_en_avant: id % 3 === 0,
  }),
);
