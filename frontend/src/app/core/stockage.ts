/** Accès localStorage tolérant (navigation privée, stockage bloqué). */
export const stockage = {
  lire<T>(cle: string, defaut: T): T {
    try {
      const s = localStorage.getItem(cle);
      return s ? (JSON.parse(s) as T) : defaut;
    } catch {
      return defaut;
    }
  },
  ecrire(cle: string, v: unknown) {
    try {
      if (v === null || v === undefined) localStorage.removeItem(cle);
      else localStorage.setItem(cle, JSON.stringify(v));
    } catch {}
  },
};
