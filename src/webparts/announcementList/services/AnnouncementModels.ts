/**
 * Modelos e mapeadores PUROS da Announcement List (sem SPFx; cobertos por testes unitários).
 */
import { IPerson } from '../../../shared/models/IListServiceModels';
import { parseDate, parseId, parsePerson, parseString } from '../../../shared/utils/parsers';
import { htmlToPlainText, sanitizeHtml } from '../../../shared/utils/htmlSanitizer';

export const PREVIEW_LENGTH: number = 200;

export interface IAnnouncement {
  id: number;
  title: string;
  author?: IPerson;
  created?: Date;
  modified?: Date;
  expires?: Date;
  /** HTML JÁ sanitizado do campo Body. */
  bodyHtml: string;
  /** Texto puro truncado para a listagem. */
  preview: string;
}

export interface IAnnouncementsResult {
  items: IAnnouncement[];
  /** URL absoluta da raiz da lista (para links DispForm.aspx). */
  listRootUrl: string;
}

export const ANNOUNCEMENT_SELECT: string[] = [
  'Id', 'Title', 'Body', 'Expires', 'Created', 'Modified', 'Author/Id', 'Author/Title'
];
export const AUTHOR_EXPAND: string[] = ['Author'];

/** Um anúncio está expirado quando `Expires` existe e é anterior a `now`. */
export function isExpired(expires: Date | undefined, now: Date): boolean {
  return !!expires && expires.getTime() < now.getTime();
}

export function mapAnnouncement(raw: any, previewLength: number = PREVIEW_LENGTH): IAnnouncement | undefined {
  if (!raw) {
    return undefined;
  }
  const id: number | undefined = parseId(raw.Id);
  if (id === undefined) {
    return undefined;
  }
  const body: string = parseString(raw.Body);
  return {
    id: id,
    title: parseString(raw.Title).trim(),
    author: parsePerson(raw.Author),
    created: parseDate(raw.Created),
    modified: parseDate(raw.Modified),
    expires: parseDate(raw.Expires),
    bodyHtml: sanitizeHtml(body),
    preview: htmlToPlainText(body, previewLength)
  };
}

/**
 * Mapeia a coleção. Com `hideExpired`, também descarta no cliente o que expirou
 * entre a consulta e a renderização (o filtro principal é feito no servidor).
 */
export function mapAnnouncements(rawItems: any[], hideExpired: boolean, now: Date): IAnnouncement[] {
  const items: IAnnouncement[] = [];
  (rawItems || []).forEach((raw: any) => {
    const item: IAnnouncement | undefined = mapAnnouncement(raw);
    if (item && !(hideExpired && isExpired(item.expires, now))) {
      items.push(item);
    }
  });
  return items;
}
