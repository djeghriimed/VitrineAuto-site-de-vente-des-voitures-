import { Pipe, PipeTransform } from '@angular/core';

const fEur = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const fNum = new Intl.NumberFormat('fr-FR');

@Pipe({ name: 'eur' })
export class EurPipe implements PipeTransform {
  transform(n: number | null | undefined) { return n == null ? '' : fEur.format(n); }
}

@Pipe({ name: 'km' })
export class KmPipe implements PipeTransform {
  transform(n: number | null | undefined) { return n == null ? '' : fNum.format(n) + ' km'; }
}
