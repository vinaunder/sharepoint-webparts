/**
 * Funções PURAS para montar URLs REST/OData e traduzir códigos HTTP.
 * Não importam nada do SPFx: são testáveis sem servidor SharePoint (ver BaseListService.test.ts).
 */
import { IListQuery, ServiceStatus } from '../models/IListServiceModels';

export const DEFAULT_TOP: number = 20;
export const MAX_TOP: number = 100;

/** Duplica aspas simples ANTES de codificar (ex.: `Comunicados 'TI'`, `RH & Pessoas`). */
export function escapeListTitle(listTitle: string): string {
  return encodeURIComponent((listTitle || '').replace(/'/g, "''"));
}

/** Garante um `$top` inteiro dentro de [1, MAX_TOP]. */
export function normalizeTop(top: any, fallback: number = DEFAULT_TOP): number {
  const parsed: number = parseInt(top, 10);
  if (isNaN(parsed) || parsed < 1) {
    return fallback;
  }
  return parsed > MAX_TOP ? MAX_TOP : parsed;
}

function trimTrailingSlash(url: string): string {
  return (url || '').replace(/\/+$/, '');
}

/** `<web>/_api/web/lists/GetByTitle('<titulo>')` */
export function buildListUrl(webUrl: string, listTitle: string): string {
  return `${trimTrailingSlash(webUrl)}/_api/web/lists/GetByTitle('${escapeListTitle(listTitle)}')`;
}

function buildQueryString(query: IListQuery, includeTop: boolean): string {
  const parts: string[] = [];
  if (query.select && query.select.length) {
    parts.push('$select=' + query.select.join(','));
  }
  if (query.expand && query.expand.length) {
    parts.push('$expand=' + query.expand.join(','));
  }
  if (query.filter) {
    parts.push('$filter=' + encodeURIComponent(query.filter));
  }
  if (query.orderBy) {
    parts.push('$orderby=' + encodeURIComponent(query.orderBy));
  }
  if (includeTop) {
    parts.push('$top=' + normalizeTop(query.top));
  }
  return parts.length ? '?' + parts.join('&') : '';
}

/** URL da coleção de itens, sempre com `$select` e `$top` explícitos (proteção do List View Threshold). */
export function buildItemsUrl(webUrl: string, listTitle: string, query: IListQuery): string {
  return `${buildListUrl(webUrl, listTitle)}/items${buildQueryString(query, true)}`;
}

/** URL de um item específico. */
export function buildItemUrl(webUrl: string, listTitle: string, id: number, query: IListQuery): string {
  return `${buildListUrl(webUrl, listTitle)}/items(${parseInt(String(id), 10)})${buildQueryString(query, false)}`;
}

/** URL do endpoint `GetItems` (consulta CAML via POST), usado para ler as respostas de um tópico. */
export function buildGetItemsUrl(webUrl: string, listTitle: string, query: IListQuery): string {
  return `${buildListUrl(webUrl, listTitle)}/GetItems${buildQueryString(query, false)}`;
}

/** URL da pasta raiz da lista (usada para montar links nativos: DispForm.aspx, Flat.aspx). */
export function buildRootFolderUrl(webUrl: string, listTitle: string): string {
  return `${buildListUrl(webUrl, listTitle)}/RootFolder?$select=ServerRelativeUrl`;
}

/**
 * Traduz o código HTTP em um status de serviço.
 * (Não se chama `describe` para não colidir com o global do Mocha.)
 */
export function describeStatus(httpStatus: number): ServiceStatus {
  switch (httpStatus) {
    case 401:
      return 'notAuthenticated';
    case 403:
      return 'accessDenied';
    case 404:
      return 'notFound';
    case 429:
    case 503:
      return 'throttled';
    default:
      return 'unknown';
  }
}

function pad(value: number): string {
  return value < 10 ? '0' + value : String(value);
}

/** Literal OData v3 de data em UTC: `datetime'2026-12-01T00:00:00Z'`. */
export function toODataDateTime(date: Date): string {
  const iso: string =
    date.getUTCFullYear() + '-' + pad(date.getUTCMonth() + 1) + '-' + pad(date.getUTCDate()) +
    'T' + pad(date.getUTCHours()) + ':' + pad(date.getUTCMinutes()) + ':' + pad(date.getUTCSeconds()) + 'Z';
  return `datetime'${iso}'`;
}

/** Filtro de anúncios não expirados: `(Expires ge datetime'<agora>') or (Expires eq null)`. */
export function buildNotExpiredFilter(now: Date): string {
  return `(Expires ge ${toODataDateTime(now)}) or (Expires eq null)`;
}

/** Converte uma URL relativa ao servidor em absoluta, usando a origem da URL do site. */
export function toAbsoluteUrl(webAbsoluteUrl: string, serverRelativeUrl: string): string {
  if (!serverRelativeUrl) {
    return '';
  }
  if (/^https?:\/\//i.test(serverRelativeUrl)) {
    return serverRelativeUrl;
  }
  const match: RegExpMatchArray | null = (webAbsoluteUrl || '').match(/^(https?:\/\/[^\/]+)/i);
  const origin: string = match ? match[1] : '';
  const path: string = serverRelativeUrl.charAt(0) === '/' ? serverRelativeUrl : '/' + serverRelativeUrl;
  return origin + path;
}

/** Link nativo do formulário de exibição: `<lista>/DispForm.aspx?ID=<id>`. */
export function buildDisplayFormUrl(listRootAbsoluteUrl: string, id: number): string {
  return `${trimTrailingSlash(listRootAbsoluteUrl)}/DispForm.aspx?ID=${parseInt(String(id), 10)}`;
}

/** Página nativa de leitura de uma discussão: `<lista>/Flat.aspx?RootFolder=<FileRef do tópico>`. */
export function buildDiscussionPageUrl(listRootAbsoluteUrl: string, topicFileRef: string): string {
  return `${trimTrailingSlash(listRootAbsoluteUrl)}/Flat.aspx?RootFolder=${encodeURIComponent(topicFileRef || '')}`;
}
