import * as React from 'react';
import { Panel, PanelType } from 'office-ui-fabric-react/lib/Panel';
import * as strings from 'DiscussionListWebPartStrings';
import * as sharedStrings from 'SharedStrings';
import { IServiceError, ViewState } from '../../../shared/models/IListServiceModels';
import StatusView, { getStatusMessage, getViewStateForError } from '../../../shared/components/StatusView';
import { formatDate, formatString, toIsoString } from '../../../shared/utils/text';
import { IDiscussionService } from '../services/DiscussionService';
import { IDiscussionDetail, IDiscussionReply, IDiscussionTopic } from '../services/DiscussionModels';
import styles from './DiscussionList.module.scss';

export interface IDiscussionDetailModalProps {
  topic: IDiscussionTopic;
  listTitle: string;
  /** Página nativa da discussão (Flat.aspx). */
  pageUrl: string;
  service: IDiscussionService;
  onDismiss: () => void;
}

export interface IDiscussionDetailModalState {
  view: ViewState;
  error?: IServiceError;
  detail?: IDiscussionDetail;
}

/**
 * Painel de leitura de um tópico. O Panel do Office UI Fabric cuida de
 * Esc para fechar, captura de foco e devolução do foco ao botão de origem.
 */
export default class DiscussionDetailModal extends React.Component<IDiscussionDetailModalProps, IDiscussionDetailModalState> {
  private _mounted: boolean = false;
  private _request: number = 0;

  constructor(props: IDiscussionDetailModalProps) {
    super(props);
    this.state = { view: 'loading' };
    this._load = this._load.bind(this);
  }

  public componentDidMount(): void {
    this._mounted = true;
    this._load();
  }

  public componentDidUpdate(prevProps: IDiscussionDetailModalProps): void {
    if (prevProps.topic.id !== this.props.topic.id || prevProps.listTitle !== this.props.listTitle) {
      this._load();
    }
  }

  public componentWillUnmount(): void {
    this._mounted = false;
  }

  public render(): JSX.Element {
    const { topic, pageUrl, onDismiss } = this.props;
    const title: string = topic.title || strings.Untitled;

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
            {topic.author && <span>{formatString(strings.StartedBy, topic.author.title)}</span>}
            {topic.author && topic.created && <span className={styles.separator} aria-hidden='true'>·</span>}
            {topic.created && (
              <time dateTime={toIsoString(topic.created)}>
                {formatString(sharedStrings.PublishedOn, formatDate(topic.created, true))}
              </time>
            )}
          </p>

          {this._renderContent()}

          {pageUrl && (
            <a className={styles.nativeLink} href={pageUrl} target='_blank' rel='noopener noreferrer'>
              {formatString(strings.OpenInSharePoint, title)}
              <span className={styles.srOnly}> {sharedStrings.OpensInNewTab}</span>
            </a>
          )}
        </article>
      </Panel>
    );
  }

  private _renderContent(): JSX.Element {
    const { view, error, detail } = this.state;

    if (view !== 'ready' || !detail) {
      const canRetry: boolean = view === 'error' || (!!error && error.status === 'notAuthenticated');
      return (
        <StatusView
          state={view}
          message={getStatusMessage(error && error.status, this.props.listTitle)}
          onRetry={canRetry ? this._load : undefined}
        />
      );
    }

    return (
      <div>
        {/* bodyHtml já foi sanitizado no serviço (htmlSanitizer.sanitizeHtml). */}
        <div className={styles.body} dangerouslySetInnerHTML={{ __html: detail.bodyHtml }} />

        <h3 className={styles.repliesHeading}>{formatString(strings.RepliesHeading, detail.replies.length)}</h3>
        {detail.replies.length
          ? (
            <ol className={styles.replies}>
              {detail.replies.map((reply: IDiscussionReply) => this._renderReply(reply))}
            </ol>
          )
          : <p>{strings.NoRepliesYet}</p>}
      </div>
    );
  }

  private _renderReply(reply: IDiscussionReply): JSX.Element {
    return (
      <li key={reply.id}>
        <p className={styles.meta}>
          {reply.author && <strong>{reply.author.title}</strong>}
          {reply.author && reply.created && <span className={styles.separator} aria-hidden='true'>·</span>}
          {reply.created && <time dateTime={toIsoString(reply.created)}>{formatDate(reply.created, true)}</time>}
        </p>
        <div className={styles.replyBody} dangerouslySetInnerHTML={{ __html: reply.bodyHtml }} />
      </li>
    );
  }

  private _load(): void {
    const { listTitle, topic, service } = this.props;
    const requestId: number = ++this._request;

    this._update({ view: 'loading', error: undefined, detail: undefined });

    service.getTopicDetail(listTitle, topic)
      .then((detail: IDiscussionDetail) => {
        if (requestId === this._request) {
          this._update({ view: 'ready', detail: detail });
        }
      })
      .catch((error: IServiceError) => {
        if (requestId === this._request) {
          this._update({ view: getViewStateForError(error), error: error });
        }
      });
  }

  private _update(patch: Partial<IDiscussionDetailModalState>): void {
    if (this._mounted) {
      this.setState(patch as IDiscussionDetailModalState);
    }
  }
}
