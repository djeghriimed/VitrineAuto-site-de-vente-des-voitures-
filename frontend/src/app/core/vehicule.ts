export type Etat = 'neuf' | 'occasion';

/** Véhicule tel que renvoyé par GET /api/vehicules (API PHP). */
export interface Vehicule {
  id: number;
  slug?: string;
  marque: string;
  modele: string;
  version: string;
  etat: Etat;
  annee: number;
  km: number;
  /** Prix TTC en euros. */
  prix: number;
  /** Essence | Diesel | Hybride | Hybride rechargeable | Électrique | GPL */
  energie: string;
  /** Manuelle | Automatique */
  boite: string;
  puissance_ch?: number;
  /** Puissance fiscale (CV). */
  cv?: number;
  couleur?: string;
  portes?: number;
  places?: number;
  /** 0 = électrique (vignette verte), 1 à 5 sinon. */
  critair?: number | null;
  /** citadine | berline | suv | break | monospace | coupe | cabriolet | utilitaire */
  forme?: string;
  /** Garantie en mois. */
  garantie?: number;
  photos: string[];
  equipements: string[];
  description?: string;
  mis_en_avant?: boolean;
  statut?: string;
}

/**
 * Normalise une fiche venant de l'API : accepte aussi d'anciens noms
 * (carburant, carrosserie, cv_fiscaux, garantie_mois) pour rester compatible pendant que l'API se stabilise.
 */
export function normaliser(r: any): Vehicule {
  const tab = (x: any): string[] =>
    Array.isArray(x) ? x : typeof x === 'string' && x ? safeJson(x) : [];
  return {
    id: Number(r.id),
    slug: r.slug,
    marque: r.marque ?? '',
    modele: r.modele ?? '',
    version: r.version ?? '',
    etat: r.etat === 'neuf' ? 'neuf' : 'occasion',
    annee: Number(r.annee) || 0,
    km: Number(r.km) || 0,
    prix: Number(r.prix) || 0,
    energie: r.energie ?? r.carburant ?? '',
    boite: r.boite ?? '',
    puissance_ch: num(r.puissance_ch),
    cv: num(r.cv ?? r.cv_fiscaux),
    couleur: r.couleur,
    portes: num(r.portes),
    places: num(r.places),
    critair: r.critair === null || r.critair === undefined || r.critair === '' ? null : Number(r.critair),
    forme: (r.forme ?? r.carrosserie ?? '').toString().toLowerCase(),
    garantie: num(r.garantie ?? r.garantie_mois),
    photos: tab(r.photos),
    equipements: tab(r.equipements),
    description: r.description,
    mis_en_avant: !!Number(r.mis_en_avant ?? 0) || r.mis_en_avant === true,
    statut: r.statut,
  };
}

function num(x: any): number | undefined {
  const n = Number(x);
  return x === null || x === undefined || x === '' || Number.isNaN(n) ? undefined : n;
}
function safeJson(s: string): string[] {
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? v : [];
  } catch {
    return s.split(',').map((x) => x.trim()).filter(Boolean);
  }
}

export const titre = (v: Vehicule) => `${v.marque} ${v.modele}`;

/** Mensualité d'un crédit amortissable (TAEG annuel converti en taux mensuel équivalent). */
export function mensualite(prix: number, mois: number, taeg: number): number {
  const r = Math.pow(1 + taeg, 1 / 12) - 1;
  return (prix * r) / (1 - Math.pow(1 + r, -mois));
}
