/**
 * Modelos e mapeadores PUROS da Discussion List (sem SPFx; cobertos por testes unitários).
 *
 * Estrutura de uma Discussion Board do SharePoint:
 *  - Tópico  = pasta (FSObjType = 1, content type "Discussion") na raiz da lista, com campo Body.
 *  - Resposta = item (content type "Message") DENTRO da pasta do tópico.
 */
import { IPerson } from '../../../shared/models/IListServiceModels';
import { parseCount, parseDate, parseId, parsePerson, parseString } from '../../../shared/utils/parsers';
import { sanitizeHtml } from '../../../shared/utils/htmlSanitizer';

export interface IDiscussionTopic {
  id: number;
  title: string;
  author?: IPerson;
  created?: Date;
  modified?: Date;
  /** `DiscussionLastUpdated`: data da última resposta (ou criação do tópico). */
  lastActivity?: Date;
  /** Número de respostas, quando a lista o disponibiliza (`ItemChildCount`). */
  replyCount?: number;
  /** Caminho relativo ao servidor da pasta do tópico (usado para ler as respostas e montar o link nativo). */
  fileRef: string;
}

export interface IDiscussionReply {
  id: number;
  author?: IPerson;
  created?: Date;
  /** HTML JÁ sanitizado. */
  bodyHtml: string;
  parentItemId?: number;
}

export interface IDiscussionDetail {
  /** HTML JÁ sanitizado do corpo do tópico. */
  bodyHtml: string;
  replies: IDiscussionReply[];
}

export interface IDiscussionTopicsResult {
  topics: IDiscussionTopic[];
  /** URL absoluta da raiz da lista (para links Flat.aspx). */
  listRootUrl: string;
}

export const TOPIC_SELECT: string[] = [
  'Id', 'Title', 'Created', 'Modified', 'DiscussionLastUpdated', 'ItemChildCount', 'FileRef', 'Author/Id', 'Author/Title'
];
export const TOPIC_BODY_SELECT: string[] = ['Id', 'Body'];
export const REPLY_SELECT: string[] = ['Id', 'Body', 'Created', 'ParentItemID', 'Author/Id', 'Author/Title'];
export const AUTHOR_EXPAND: string[] = ['Author'];

export function mapTopic(raw: any): IDiscussionTopic | undefined {
  if (!raw) {
    return undefined;
  }
  const id: number | undefined = parseId(raw.Id);
  if (id === undefined) {
    return undefined;
  }
  const created: Date | undefined = parseDate(raw.Created);
  const modified: Date | undefined = parseDate(raw.Modified);
  return {
    id: id,
    title: parseString(raw.Title).trim(),
    author: parsePerson(raw.Author),
    created: created,
    modified: modified,
    lastActivity: parseDate(raw.DiscussionLastUpdated) || modified || created,
    replyCount: parseCount(raw.ItemChildCount),
    fileRef: parseString(raw.FileRef)
  };
}

export function mapTopics(rawItems: any[]): IDiscussionTopic[] {
  const topics: IDiscussionTopic[] = [];
  (rawItems || []).forEach((raw: any) => {
    const topic: IDiscussionTopic | undefined = mapTopic(raw);
    if (topic) {
      topics.push(topic);
    }
  });
  return topics;
}

export function mapReply(raw: any): IDiscussionReply | undefined {
  if (!raw) {
    return undefined;
  }
  const id: number | undefined = parseId(raw.Id);
  if (id === undefined) {
    return undefined;
  }
  return {
    id: id,
    author: parsePerson(raw.Author),
    created: parseDate(raw.Created),
    bodyHtml: sanitizeHtml(parseString(raw.Body)),
    parentItemId: parseId(raw.ParentItemID)
  };
}

export function mapReplies(rawItems: any[]): IDiscussionReply[] {
  const replies: IDiscussionReply[] = [];
  (rawItems || []).forEach((raw: any) => {
    const reply: IDiscussionReply | undefined = mapReply(raw);
    if (reply) {
      replies.push(reply);
    }
  });
  return replies;
}

/** CAML para ler as mensagens de dentro da pasta do tópico, da mais antiga para a mais recente. */
export const REPLIES_VIEW_XML: string =
  "<View><Query><OrderBy><FieldRef Name='Created' Ascending='TRUE'/></OrderBy></Query><RowLimit>500</RowLimit></View>";
