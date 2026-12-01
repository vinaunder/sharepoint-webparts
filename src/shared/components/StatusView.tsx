import * as React from 'react';
import { Spinner, SpinnerSize } from 'office-ui-fabric-react/lib/Spinner';
import { DefaultButton } from 'office-ui-fabric-react/lib/Button';
import * as strings from 'SharedStrings';
import { IServiceError, ServiceStatus, ViewState } from '../models/IListServiceModels';
import { formatString } from '../utils/text';
import styles from './StatusView.module.scss';

/** Mensagem acionável para cada status de serviço. */
export function getStatusMessage(status: ServiceStatus | undefined, listTitle: string): string {
  switch (status) {
    case 'notAuthenticated':
      return strings.NotAuthenticated;
    case 'accessDenied':
      return formatString(strings.AccessDenied, listTitle);
    case 'notFound':
      return formatString(strings.NotFound, listTitle);
    case 'throttled':
      return strings.Throttled;
    default:
      return strings.UnknownError;
  }
}

/** Converte um erro de serviço no estado de UI correspondente. */
export function getViewStateForError(error: IServiceError | undefined): ViewState {
  return error && (error.status === 'accessDenied' || error.status === 'notAuthenticated') ? 'accessDenied' : 'error';
}

export interface IStatusViewProps {
  state: ViewState;
  /** Mensagem a exibir (para `empty`, `accessDenied`, `error`). */
  message?: string;
  /** Exibido no estado `error` (e em `accessDenied` por sessão expirada). */
  onRetry?: () => void;
}

/** Renderiza os estados não-`ready`: loading, empty, accessDenied e error. */
export default class StatusView extends React.Component<IStatusViewProps, {}> {
  public render(): JSX.Element | null {
    const { state, message, onRetry } = this.props;

    switch (state) {
      case 'loading':
        return (
          <div className={styles.statusView} role='status' aria-live='polite'>
            <Spinner size={SpinnerSize.medium} label={strings.Loading} />
          </div>
        );

      case 'empty':
        return (
          <div className={styles.statusView}>
            <p className={styles.emptyMessage}>{message}</p>
          </div>
        );

      case 'accessDenied':
      case 'error':
        return (
          <div className={`${styles.statusView} ${styles.alert}`} role='alert'>
            <p className={styles.alertMessage}>{message}</p>
            {onRetry && (
              <DefaultButton text={strings.RetryButton} onClick={onRetry} />
            )}
          </div>
        );

      default:
        return null;
    }
  }
}
