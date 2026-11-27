/**
 * Réglages du site. Le nom, l'adresse et le téléphone sont des EXEMPLES
 * (garage fictif « Vitrine Auto ») à remplacer par ceux du vrai garage.
 */
export const SITE = {
  nom: 'Vitrine Auto',
  telephone: '01 23 45 67 89',
  telephoneLien: '+33123456789',
  email: 'contact@vitrine-auto.example',
  adresse: ['12 avenue de la République', '75011 Paris'],
  horaires: [
    ['Lundi à vendredi', '9 h – 19 h'],
    ['Samedi', '9 h – 18 h'],
    ['Dimanche', 'Fermé'],
  ] as [string, string][],
  /** URL de l'API PHP. En dev, /api est redirigé vers http://localhost:8000 (proxy.conf.json). */
  apiUrl: '/api',
  /** Crédit indicatif affiché sur les fiches (exemple, à valider avec l'organisme de financement). */
  credit: { mois: 60, taeg: 0.059 },
};
