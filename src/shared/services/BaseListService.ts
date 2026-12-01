/**
 * Wrapper de SPHttpClient compartilhado pelos serviços das duas Web Parts.
 * As funções puras (URLs, status HTTP) vivem em ODataHelpers.ts e são reexportadas aqui.
 */
import { SPHttpClient, SPHttpClientResponse, ISPHttpClientOptions } from '@microsoft/sp-http';
import { IServiceError } from '../models/IListServiceModels';
import { buildRootFolderUrl, describeStatus, toAbsoluteUrl } from './ODataHelpers';

export * from './ODataHelpers';

/** Cabeçalhos compatíveis com SharePoint 2019 / SE (JSON light na resposta, sem OData-Version 4.0). */
const READ_HEADERS: { [key: string]: string } = {
  'Accept': 'application/json;odata=nometadata',
  'odata-version': ''
};

export abstract class BaseListService {
  /** Cache simples da URL raiz por título de lista. */
  private _rootUrlCache: { [listTitle: string]: string } = {};

  constructor(protected spHttpClient: SPHttpClient, protected webAbsoluteUrl: string) {
  }

  /** URL absoluta da pasta raiz da lista (ex.: https://srv/sites/x/Lists/Comunicados). */
  public getListRootUrl(listTitle: string): Promise<string> {
    const cached: string = this._rootUrlCache[listTitle];
    if (cached) {
      return Promise.resolve(cached);
    }
    return this.getJson<{ ServerRelativeUrl: string }>(buildRootFolderUrl(this.webAbsoluteUrl, listTitle))
      .then((folder: { ServerRelativeUrl: string }) => {
        const url: string = toAbsoluteUrl(this.webAbsoluteUrl, folder && folder.ServerRelativeUrl);
        this._rootUrlCache[listTitle] = url;
        return url;
      });
  }

  protected getJson<T>(url: string): Promise<T> {
    return this._handle<T>(this.spHttpClient.get(url, SPHttpClient.configurations.v1, { headers: READ_HEADERS }));
  }

  protected postJson<T>(url: string, body: any): Promise<T> {
    const options: ISPHttpClientOptions = {
      headers: {
        'Accept': 'application/json;odata=nometadata',
        'Content-Type': 'application/json;odata=verbose',
        'odata-version': ''
      },
      body: JSON.stringify(body)
    };
    return this._handle<T>(this.spHttpClient.post(url, SPHttpClient.configurations.v1, options));
  }

  /** Extrai `value` de respostas de coleção em JSON light. */
  protected getCollection<T>(url: string): Promise<T[]> {
    return this.getJson<{ value: T[] }>(url).then((data: { value: T[] }) => (data && data.value) || []);
  }

  private _handle<T>(request: Promise<SPHttpClientResponse>): Promise<T> {
    return request.then(
      (response: SPHttpClientResponse) => {
        if (response.ok) {
          return response.json() as Promise<T>;
        }
        const error: IServiceError = {
          status: describeStatus(response.status),
          httpStatus: response.status,
          message: response.statusText
        };
        return Promise.reject(error) as any;
      },
      (networkError: any) => {
        const error: IServiceError = {
          status: 'unknown',
          message: networkError && networkError.message
        };
        return Promise.reject(error) as any;
      }
    );
  }
}
