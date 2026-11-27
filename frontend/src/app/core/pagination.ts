import { HttpClient } from '@angular/common/http';
import { firstValueFrom, timeout } from 'rxjs';

/**
 * Récupère toutes les pages d'une liste paginée de l'API PHP
 * ({data, total, page, par_page, pages}, par_page ≤ 100). Accepte aussi un tableau simple.
 */
export async function toutesLesPages<T = any>(http: HttpClient, url: string, params: Record<string, string | number> = {}, max = 20): Promise<T[]> {
  const res: T[] = [];
  for (let page = 1; page <= max; page++) {
    const r: any = await firstValueFrom(http.get<any>(url, { params: { ...params, par_page: 100, page } }).pipe(timeout(10000)));
    if (Array.isArray(r)) return r;
    if (!r || !Array.isArray(r.data)) throw new Error('Réponse API inattendue');
    res.push(...r.data);
    if (!r.pages || page >= r.pages) break;
  }
  return res;
}
