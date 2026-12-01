import * as React from 'react';
import { Panel, PanelType } from 'office-ui-fabric-react/lib/Panel';
import * as strings from 'AnnouncementListWebPartStrings';
import * as sharedStrings from 'SharedStrings';
import { formatDate, formatString, toIsoString } from '../../../shared/utils/text';
import { IAnnouncement } from '../services/AnnouncementModels';
import ExpirationBadge from './ExpirationBadge';
import styles from './AnnouncementList.module.scss';

export interface IAnnouncementDetailModalProps {
  item: IAnnouncement;
  /** Link para o item original (DispForm.aspx?ID=...). */
  displayFormUrl: string;
  onDismiss: () => void;
}

/**
 * Painel de detalhes de um comunicado. O conteúdo já veio na listagem, então não há nova requisição.
 * O Panel do Office UI Fabric cuida de Esc, captura de foco e devolução do foco.
 */
export default class AnnouncementDetailModal extends React.Component<IAnnouncementDetailModalProps, {}> {
  public render(): JSX.Element {
    const { item, displayFormUrl, onDismiss } = this.props;
    const title: string = item.title || strings.Untitled;

    return (
      <Panel
        isOpen={true}
        type={PanelType.medium}
        isLightDismiss={true}
        headerText={title}
        closeButtonAriaLabel={sharedStrings.ClosePanel}
        onDismiss={onDismiss}
      >
        <article className={styles.detail}>
          <p className={styles.meta}>
            {item.created && (
              <time dateTime={toIsoString(item.created)}>
                {formatString(sharedStrings.PublishedOn, formatDate(item.created, true))}
              </time>
            )}
            {item.created && item.author && <span className={styles.separator} aria-hidden='true'>·</span>}
            {item.author && <span>{formatString(sharedStrings.By, item.author.title)}</span>}
          </p>
          <ExpirationBadge expires={item.expires} now={new Date()} />

          {/* bodyHtml já foi sanitizado no mapeamento (htmlSanitizer.sanitizeHtml). */}
          <div className={styles.body} dangerouslySetInnerHTML={{ __html: item.bodyHtml }} />

          {displayFormUrl && (
            <a className={styles.nativeLink} href={displayFormUrl} target='_blank' rel='noopener noreferrer'>
              {formatString(strings.OpenInSharePoint, title)}
              <span className={styles.srOnly}> {sharedStrings.OpensInNewTab}</span>
            </a>
          )}
        </article>
      </Panel>
    );
  }
}
