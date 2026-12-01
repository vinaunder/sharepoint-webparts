import { BaseListService, buildGetItemsUrl, buildItemsUrl, buildItemUrl } from '../../../shared/services/BaseListService';
import { sanitizeHtml } from '../../../shared/utils/htmlSanitizer';
import {
  AUTHOR_EXPAND,
  IDiscussionDetail,
  IDiscussionTopic,
  IDiscussionTopicsResult,
  mapReplies,
  mapTopics,
  REPLIES_VIEW_XML,
  REPLY_SELECT,
  TOPIC_BODY_SELECT,
  TOPIC_SELECT
} from './DiscussionModels';

/** Contrato usado pelos componentes (permite dublês em testes). */
export interface IDiscussionService {
  getTopics(listTitle: string, top: number): Promise<IDiscussionTopicsResult>;
  getTopicDetail(listTitle: string, topic: IDiscussionTopic): Promise<IDiscussionDetail>;
}

export class DiscussionService extends BaseListService implements IDiscussionService {

  /** Tópicos (pastas) mais recentemente modificados primeiro. */
  public getTopics(listTitle: string, top: number): Promise<IDiscussionTopicsResult> {
    const url: string = buildItemsUrl(this.webAbsoluteUrl, listTitle, {
      select: TOPIC_SELECT,
      expand: AUTHOR_EXPAND,
      filter: 'FSObjType eq 1',
      orderBy: 'Modified desc',
      top: top
    });

    return Promise.all<any>([
      this.getCollection<any>(url),
      this.getListRootUrl(listTitle)
    ]).then((results: any[]) => {
      return {
        topics: mapTopics(results[0]),
        listRootUrl: results[1] as string
      };
    });
  }

  /** Corpo do tópico + todas as respostas da pasta do tópico. */
  public getTopicDetail(listTitle: string, topic: IDiscussionTopic): Promise<IDiscussionDetail> {
    const bodyUrl: string = buildItemUrl(this.webAbsoluteUrl, listTitle, topic.id, { select: TOPIC_BODY_SELECT });
    const repliesUrl: string = buildGetItemsUrl(this.webAbsoluteUrl, listTitle, {
      select: REPLY_SELECT,
      expand: AUTHOR_EXPAND
    });
    const repliesBody: any = {
      query: {
        __metadata: { type: 'SP.CamlQuery' },
        ViewXml: REPLIES_VIEW_XML,
        FolderServerRelativeUrl: topic.fileRef
      }
    };

    return Promise.all<any>([
      this.getJson<any>(bodyUrl),
      this.postJson<{ value: any[] }>(repliesUrl, repliesBody)
    ]).then((results: any[]) => {
      const topicItem: any = results[0] || {};
      const repliesData: { value: any[] } = results[1] || { value: [] };
      return {
        bodyHtml: sanitizeHtml(topicItem.Body || ''),
        replies: mapReplies(repliesData.value)
      };
    });
  }
}
