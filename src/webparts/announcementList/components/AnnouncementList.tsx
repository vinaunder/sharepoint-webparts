import * as React from 'react';
import * as strings from 'AnnouncementListWebPartStrings';
import * as sharedStrings from 'SharedStrings';
import { IServiceError, OpenMode, ViewState } from '../../../shared/models/IListServiceModels';
import { buildDisplayFormUrl } from '../../../shared/services/ODataHelpers';
import StatusView, { getStatusMessage, getViewStateForError } from '../../../shared/components/StatusView';
import { formatDate, formatString, toIsoString } from '../../../shared/utils/text';
import { IAnnouncementService } from '../services/AnnouncementService';
import { IAnnouncement, IAnnouncementsResult } from '../services/AnnouncementModels';
import AnnouncementDetailModal from './AnnouncementDetailModal';
import ExpirationBadge from './ExpirationBadge';
import styles from './AnnouncementList.module.scss';

export interface IAnnouncementListProps {
  title: string;
  listTitle: string;
  top: number;
  hideExpired: boolean;
  openMode: OpenMode;
  service: IAnnouncementService;
}

export interface IAnnouncementListState {
  view: ViewState;
  error?: IServiceError;
  items: IAnnouncement[];
  listRootUrl: string;
  selected?: IAnnouncement;
}

export default class AnnouncementList extends React.Component<IAnnouncementListProps, IAnnouncementListState> {
  private _mounted: boolean = false;
  private _request: number = 0;

  constructor(props: IAnnouncementListProps) {
    super(props);
    this.state = {
      view: 'loading',
      items: [],
      listRootUrl: ''
    };
    this._load = this._load.bind(this);
    this._onDismissDetail = this._onDismissDetail.bind(this);
  }

  public componentDidMount(): void {
    this._mounted = true;
    this._load();
  }

  public componentDidUpdate(prevProps: IAnnouncementListProps): void {
    if (prevProps.listTitle !== this.props.listTitle ||
      prevProps.top !== this.props.top ||
      prevProps.hideExpired !== this.props.hideExpired ||
      prevProps.service !== this.props.service) {
      this._load();
    }
  }

  public componentWillUnmount(): void {
    this._mounted = false;
  }

  public render(): JSX.Element {
    const { title } = this.props;
    const { selected, listRootUrl } = this.state;

    return (
      <section className={styles.announcementList}>
        {title && <h2 className={styles.title}>{title}</h2>}
        {this._renderBody()}
        {selected && (
          <AnnouncementDetailModal
            item={selected}
            displayFormUrl={listRootUrl ? buildDisplayFormUrl(listRootUrl, selected.id) : ''}
            onDismiss={this._onDismissDetail}
          />
        )}
      </section>
    );
  }

  private _renderBody(): JSX.Element {
    const { view, error, items } = this.state;

    if (view !== 'ready') {
      const message: string = view === 'empty'
        ? (this.props.listTitle ? strings.EmptyMessage : sharedStrings.ListNotConfigured)
        : getStatusMessage(error && error.status, this.props.listTitle);
      const canRetry: boolean = view === 'error' || (!!error && error.status === 'notAuthenticated');
      return <StatusView state={view} message={message} onRetry={canRetry ? this._load : undefined} />;
    }

    const now: Date = new Date();
    return (
      <ul className={styles.items}>
        {items.map((item: IAnnouncement) => this._renderItem(item, now))}
      </ul>
    );
  }

  private _renderItem(item: IAnnouncement, now: Date): JSX.Element {
    const label: string = item.title || strings.Untitled;
    const { listRootUrl } = this.state;

    return (
      <li key={item.id}>
        <h3 className={styles.itemTitle}>
          {this.props.openMode === 'newTab' && listRootUrl
            ? (
              <a
                className={styles.itemLink}
                href={buildDisplayFormUrl(listRootUrl, item.id)}
                target='_blank'
                rel='noopener noreferrer'
              >
                {label}
                <span className={styles.srOnly}> {sharedStrings.OpensInNewTab}</span>
              </a>
            )
            : (
              <button type='button' className={styles.itemLink} onClick={() => this._open(item)}>
                {label}
              </button>
            )}
        </h3>
        <p className={styles.meta}>
          {item.created && (
            <time dateTime={toIsoString(item.created)}>
              {formatString(sharedStrings.PublishedOn, formatDate(item.created))}
            </time>
          )}
          {item.created && item.author && <span className={styles.separator} aria-hidden='true'>·</span>}
          {item.author && <span>{formatString(sharedStrings.By, item.author.title)}</span>}
        </p>
        <ExpirationBadge expires={item.expires} now={now} />
        {item.preview && <p className={styles.preview}>{item.preview}</p>}
      </li>
    );
  }

  private _load(): void {
    const { listTitle, top, hideExpired, service } = this.props;
    const requestId: number = ++this._request;

    if (!listTitle) {
      this._update({ view: 'empty', error: undefined, items: [], selected: undefined });
      return;
    }

    this._update({ view: 'loading', error: undefined, selected: undefined });

    service.getAnnouncements(listTitle, top, hideExpired)
      .then((result: IAnnouncementsResult) => {
        if (requestId !== this._request) {
          return;
        }
        this._update({
          view: result.items.length ? 'ready' : 'empty',
          items: result.items,
          listRootUrl: result.listRootUrl
        });
      })
      .catch((error: IServiceError) => {
        if (requestId !== this._request) {
          return;
        }
        this._update({ view: getViewStateForError(error), error: error, items: [] });
      });
  }

  /** Único ponto de `setState`: nunca atualiza um componente desmontado. */
  private _update(patch: Partial<IAnnouncementListState>): void {
    if (this._mounted) {
      this.setState(patch as IAnnouncementListState);
    }
  }

  private _open(item: IAnnouncement): void {
    this._update({ selected: item });
  }

  private _onDismissDetail(): void {
    this._update({ selected: undefined });
  }
}
