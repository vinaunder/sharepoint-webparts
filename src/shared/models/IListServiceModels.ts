/**
 * Modelos comuns às duas Web Parts.
 * Mantido livre de imports do SPFx para poder ser usado em testes unitários puros.
 */

/** Resultado normalizado de um código HTTP (ver `describeStatus`). */
export type ServiceStatus = 'notAuthenticated' | 'accessDenied' | 'notFound' | 'throttled' | 'unknown';

/** Os 5 estados explícitos de UI exigidos pelo guia de arquitetura. */
export type ViewState = 'loading' | 'ready' | 'empty' | 'accessDenied' | 'error';

/** Como um item é aberto ao ser ativado na listagem. */
export type OpenMode = 'panel' | 'newTab';

/** Erro rejeitado pelos serviços. Objeto simples (e não `extends Error`) para `instanceof` não falhar em ES5. */
export interface IServiceError {
  status: ServiceStatus;
  httpStatus?: number;
  message?: string;
}

export interface IPerson {
  id?: number;
  title: string;
}

/** Parâmetros OData aceitos por `buildItemsUrl`. */
export interface IListQuery {
  select: string[];
  expand?: string[];
  filter?: string;
  orderBy?: string;
  top?: number;
}

/** Propriedades comuns de Property Pane das duas Web Parts. */
export interface IBaseListWebPartProps {
  title: string;
  listTitle: string;
  top: number;
  openMode: OpenMode;
}

export function isServiceError(value: any): value is IServiceError {
  return !!value && typeof value === 'object' && typeof value.status === 'string';
}
