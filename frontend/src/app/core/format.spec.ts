import { EurPipe, KmPipe } from './format';

/** Les espaces insécables de Intl (U+202F, U+00A0) sont ramenés à des espaces simples pour comparer. */
const plat = (s: string) => s.replace(/[  ]/g, ' ');

describe('Pipes de format', () => {
  it('affiche un prix en euros, sans centimes', () => {
    expect(plat(new EurPipe().transform(17490))).toBe('17 490 €');
  });

  it('affiche un kilométrage', () => {
    expect(plat(new KmPipe().transform(112000))).toBe('112 000 km');
  });

  it('renvoie une chaîne vide sans valeur', () => {
    expect(new EurPipe().transform(null)).toBe('');
    expect(new KmPipe().transform(undefined)).toBe('');
  });
});
