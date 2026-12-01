/** Utilitários de texto puros (sem dependências do SPFx). */

/** `formatString('Lista {0} não encontrada', 'X')` → `'Lista X não encontrada'`. */
export function formatString(template: string, ...args: any[]): string {
  return (template || '').replace(/\{(\d+)\}/g, (match: string, index: string) => {
    const value: any = args[parseInt(index, 10)];
    return value === undefined || value === null ? match : String(value);
  });
}

const ACCENT_MAP: { [char: string]: string } = {
  'á': 'a', 'à': 'a', 'â': 'a', 'ã': 'a', 'ä': 'a',
  'é': 'e', 'è': 'e', 'ê': 'e', 'ë': 'e',
  'í': 'i', 'ì': 'i', 'î': 'i', 'ï': 'i',
  'ó': 'o', 'ò': 'o', 'ô': 'o', 'õ': 'o', 'ö': 'o',
  'ú': 'u', 'ù': 'u', 'û': 'u', 'ü': 'u',
  'ç': 'c', 'ñ': 'n'
};

/** Minúsculas sem acentos, para busca client-side (`String.prototype.normalize` não existe no IE11). */
export function foldText(text: string): string {
  return (text || '').toLowerCase().replace(/[áàâãäéèêëíìîïóòôõöúùûüçñ]/g, (c: string) => ACCENT_MAP[c] || c);
}

/** `true` se todos os termos da busca aparecem em algum dos campos. */
export function matchesSearch(search: string, fields: string[]): boolean {
  const terms: string[] = foldText(search).split(/\s+/).filter((t: string) => t.length > 0);
  if (!terms.length) {
    return true;
  }
  const haystack: string = foldText(fields.join(' '));
  for (let i: number = 0; i < terms.length; i++) {
    if (haystack.indexOf(terms[i]) < 0) {
      return false;
    }
  }
  return true;
}

/** Data curta legível na cultura do navegador. Retorna '' para datas ausentes. */
export function formatDate(date: Date | undefined, includeTime: boolean = false): string {
  if (!date) {
    return '';
  }
  const options: any = { day: '2-digit', month: '2-digit', year: 'numeric' };
  if (includeTime) {
    options.hour = '2-digit';
    options.minute = '2-digit';
  }
  try {
    return includeTime ? date.toLocaleString(undefined, options) : date.toLocaleDateString(undefined, options);
  } catch (e) {
    return date.toLocaleString();
  }
}

/** Valor para o atributo `dateTime` de `<time>`. */
export function toIsoString(date: Date | undefined): string {
  return date ? date.toISOString() : '';
}
