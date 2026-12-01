import * as React from 'react';
import * as strings from 'AnnouncementListWebPartStrings';
import { formatDate, formatString, toIsoString } from '../../../shared/utils/text';
import { isExpired } from '../services/AnnouncementModels';
import styles from './AnnouncementList.module.scss';

export interface IExpirationBadgeProps {
  expires?: Date;
  now: Date;
}

/** Indicador visual + textual de expiração (o status nunca é transmitido só por cor). */
export default class ExpirationBadge extends React.Component<IExpirationBadgeProps, {}> {
  public render(): JSX.Element | null {
    const { expires, now } = this.props;
    if (!expires) {
      return null;
    }
    const expired: boolean = isExpired(expires, now);
    return (
      <span className={expired ? styles.badgeExpired : styles.badgeExpires}>
        <time dateTime={toIsoString(expires)}>
          {formatString(expired ? strings.ExpiredOn : strings.ExpiresOn, formatDate(expires))}
        </time>
      </span>
    );
  }
}
