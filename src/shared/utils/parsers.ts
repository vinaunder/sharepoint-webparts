/**
 * Parsers puros e tolerantes para valores vindos da REST API do SharePoint.
 * Campos ausentes, nulos ou inválidos nunca lançam exceção.
 */
import { IPerson } from '../models/IListServiceModels';

/** Converte string ISO (ou Date) em Date; retorna `undefined` para valores ausentes/inválidos. */
export function parseDate(value: any): Date | undefined {
  if (value === null || value === undefined || value === '') {
    return undefined;
  }
  const date: Date = value instanceof Date ? new Date(value.getTime()) : new Date(String(value));
  return isNaN(date.getTime()) ? undefined : date;
}

/** Lê `{ Title, Id }` de um campo de pessoa expandido (Author/Editor). */
export function parsePerson(value: any): IPerson | undefined {
  if (!value || typeof value !== 'object' || !value.Title) {
    return undefined;
  }
  const person: IPerson = { title: String(value.Title) };
  if (typeof value.Id === 'number') {
    person.id = value.Id;
  }
  return person;
}

/**
 * Lê contadores que o SharePoint devolve em formatos variados:
 * `3`, `"3"` ou `"12;#3"` (lookup). Retorna `undefined` quando não disponível.
 */
export function parseCount(value: any): number | undefined {
  if (value === null || value === undefined || value === '') {
    return undefined;
  }
  if (typeof value === 'number') {
    return isNaN(value) ? undefined : value;
  }
  const text: string = String(value);
  const raw: string = text.indexOf(';#') >= 0 ? text.substring(text.lastIndexOf(';#') + 2) : text;
  const parsed: number = parseInt(raw, 10);
  return isNaN(parsed) ? undefined : parsed;
}

/** Lê um inteiro positivo (ex.: Id); `undefined` se inválido. */
export function parseId(value: any): number | undefined {
  const parsed: number = parseInt(value, 10);
  return isNaN(parsed) || parsed < 1 ? undefined : parsed;
}

export function parseString(value: any): string {
  return value === null || value === undefined ? '' : String(value);
}
