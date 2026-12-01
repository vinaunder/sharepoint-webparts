import * as React from 'react';
import { getId } from 'office-ui-fabric-react/lib/Utilities';
import * as strings from 'DiscussionListWebPartStrings';
import * as sharedStrings from 'SharedStrings';
import { IServiceError, OpenMode, ViewState } from '../../../shared/models/IListServiceModels';
import { buildDiscussionPageUrl } from '../../../shared/services/ODataHelpers';
import StatusView, { getStatusMessage, getViewStateForError } from '../../../shared/components/StatusView';
import { formatDate, formatString, matchesSearch, toIsoString } from '../../../shared/utils/text';
import { IDiscussionService } from '../services/DiscussionService';
import { IDiscussionTopic, IDiscussionTopicsResult } from '../services/DiscussionModels';
import DiscussionDetailModal from './DiscussionDetailModal';
import styles from './DiscussionList.module.scss';

export interface IDiscussionListProps {
  title: string;
  listTitle: string;
  top: number;
  openMode: OpenMode;
  service: IDiscussionService;
}

export interface IDiscussionListState {
  view: ViewState;
  error?: IServiceError;
  topics: IDiscussionTopic[];
  listRootUrl: string;
  search: string;
  selected?: IDiscussionTopic;
}

export function getReplyCountLabel(count: number | undefined): string {
  if (count === undefined) {
    return '';
  }
  if (count === 0) {
    return strings.NoReplies;
  }
  return count === 1 ? strings.OneReply : formatString(strings.ManyReplies, count);
}

export default class DiscussionList extends React.Component<IDiscussionListProps, IDiscussionListState> {
  private _mounted: boolean = false;
  private _request: number = 0;
  private _searchId: string = getId('discussionSearch');

  constructor(props: IDiscussionListProps) {
    super(props);
    this.state = {
      view: 'loading',
      topics: [],
      listRootUrl: '',
      search: ''
    };
    this._load = this._load.bind(this);
    this._onSearchChange = this._onSearchChange.bind(this);
    this._onDismissDetail = this._onDismissDetail.bind(this);
  }

  public componentDidMount(): void {
    this._mounted = true;
    this._load();
  }

  public componentDidUpdate(prevProps: IDiscussionListProps): void {
    if (prevProps.listTitle !== this.props.listTitle ||
      prevProps.top !== this.props.top ||
      prevProps.service !== this.props.service) {
      this._load();
    }
  }

  public componentWillUnmount(): void {
    this._mounted = false;
  }

  public render(): JSX.Element {
    const { title } = this.props;
    const { selected } = this.state;

    return (
      <section className={styles.discussionList}>
        {title && <h2 className={styles.title}>{title}</h2>}
        {this._renderBody()}
        {selected && (
          <DiscussionDetailModal
            topic={selected}
            listTitle={this.props.listTitle}
            pageUrl={buildDiscussionPageUrl(this.state.listRootUrl, selected.fileRef)}
            service={this.props.service}
            onDismiss={this._onDismissDetail}
          />
        )}
      </section>
    );
  }

  private _renderBody(): JSX.Element {
    const { view, error, topics, search } = this.state;

    if (view !== 'ready') {
      const message: string = view === 'empty'
        ? (this.props.listTitle ? strings.EmptyMessage : sharedStrings.ListNotConfigured)
        : getStatusMessage(error && error.status, this.props.listTitle);
      const canRetry: boolean = view === 'error' || (!!error && error.status === 'notAuthenticated');
      return <StatusView state={view} message={message} onRetry={canRetry ? this._load : undefined} />;
    }

    const visible: IDiscussionTopic[] = topics.filter((topic: IDiscussionTopic) =>
      matchesSearch(search, [topic.title, topic.author ? topic.author.title : '']));

    return (
      <div>
        <div className={styles.search}>
          <label htmlFor={this._searchId}>{sharedStrings.SearchLabel}</label>
          <input
            id={this._searchId}
            type='search'
            value={search}
            placeholder={sharedStrings.SearchPlaceholder}
            onChange={this._onSearchChange}
          />
        </div>

        <p className={search ? styles.resultCount : styles.srOnly} role='status' aria-live='polite'>
          {search
            ? (visible.length
              ? formatString(sharedStrings.SearchResultsCount, visible.length, topics.length)
              : formatString(sharedStrings.NoSearchResults, search))
            : ''}
        </p>

        {visible.length > 0 && (
          <ul className={styles.items}>
            {visible.map((topic: IDiscussionTopic) => this._renderTopic(topic))}
          </ul>
        )}
      </div>
    );
  }

  private _renderTopic(topic: IDiscussionTopic): JSX.Element {
    const label: string = topic.title || strings.Untitled;
    const replies: string = getReplyCountLabel(topic.replyCount);

    return (
      <li key={topic.id}>
        <h3 className={styles.itemTitle}>
          {this.props.openMode === 'newTab'
            ? (
              <a
                className={styles.itemLink}
                href={buildDiscussionPageUrl(this.state.listRootUrl, topic.fileRef)}
                target='_blank'
                rel='noopener noreferrer'
              >
                {label}
                <span className={styles.srOnly}> {sharedStrings.OpensInNewTab}</span>
              </a>
            )
            : (
              <button type='button' className={styles.itemLink} onClick={() => this._open(topic)}>
                {label}
              </button>
            )}
        </h3>
        <p className={styles.meta}>
          {topic.author && <span>{formatString(strings.StartedBy, topic.author.title)}</span>}
          {topic.author && topic.lastActivity && <span className={styles.separator} aria-hidden='true'>·</span>}
          {topic.lastActivity && (
            <time dateTime={toIsoString(topic.lastActivity)}>
              {formatString(strings.LastActivity, formatDate(topic.lastActivity, true))}
            </time>
          )}
          {replies && <span className={styles.separator} aria-hidden='true'>·</span>}
          {replies && <span>{replies}</span>}
        </p>
      </li>
    );
  }

  private _load(): void {
    const { listTitle, top, service } = this.props;
    const requestId: number = ++this._request;

    if (!listTitle) {
      this._update({ view: 'empty', error: undefined, topics: [], selected: undefined });
      return;
    }

    this._update({ view: 'loading', error: undefined, selected: undefined });

    service.getTopics(listTitle, top)
      .then((result: IDiscussionTopicsResult) => {
        if (requestId !== this._request) {
          return;
        }
        this._update({
          view: result.topics.length ? 'ready' : 'empty',
          topics: result.topics,
          listRootUrl: result.listRootUrl
        });
      })
      .catch((error: IServiceError) => {
        if (requestId !== this._request) {
          return;
        }
        this._update({ view: getViewStateForError(error), error: error, topics: [] });
      });
  }

  /** Único ponto de `setState`: nunca atualiza um componente desmontado. */
  private _update(patch: Partial<IDiscussionListState>): void {
    if (this._mounted) {
      this.setState(patch as IDiscussionListState);
    }
  }

  private _open(topic: IDiscussionTopic): void {
    this._update({ selected: topic });
  }

  private _onDismissDetail(): void {
    this._update({ selected: undefined });
  }

  private _onSearchChange(event: React.FormEvent<HTMLInputElement>): void {
    this._update({ search: event.currentTarget.value });
  }
}
