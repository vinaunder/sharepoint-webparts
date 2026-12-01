import { BaseListService, buildItemsUrl, buildNotExpiredFilter } from '../../../shared/services/BaseListService';
import {
  ANNOUNCEMENT_SELECT,
  AUTHOR_EXPAND,
  IAnnouncementsResult,
  mapAnnouncements
} from './AnnouncementModels';

/** Contrato usado pelos componentes (permite dublês em testes). */
export interface IAnnouncementService {
  getAnnouncements(listTitle: string, top: number, hideExpired: boolean): Promise<IAnnouncementsResult>;
}

export class AnnouncementService extends BaseListService implements IAnnouncementService {

  /** Anúncios mais recentes primeiro; opcionalmente sem os expirados. */
  public getAnnouncements(listTitle: string, top: number, hideExpired: boolean): Promise<IAnnouncementsResult> {
    const now: Date = new Date();
    const url: string = buildItemsUrl(this.webAbsoluteUrl, listTitle, {
      select: ANNOUNCEMENT_SELECT,
      expand: AUTHOR_EXPAND,
      filter: hideExpired ? buildNotExpiredFilter(now) : undefined,
      orderBy: 'Created desc',
      top: top
    });

    return Promise.all<any>([
      this.getCollection<any>(url),
      this.getListRootUrl(listTitle)
    ]).then((results: any[]) => {
      return {
        items: mapAnnouncements(results[0], hideExpired, now),
        listRootUrl: results[1] as string
      };
    });
  }
}
