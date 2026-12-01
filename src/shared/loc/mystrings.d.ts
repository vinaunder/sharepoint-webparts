declare interface ISharedStrings {
  Loading: string;
  RetryButton: string;
  ListNotConfigured: string;
  NotAuthenticated: string;
  AccessDenied: string;
  NotFound: string;
  Throttled: string;
  UnknownError: string;
  SearchLabel: string;
  SearchPlaceholder: string;
  NoSearchResults: string;
  SearchResultsCount: string;
  ClosePanel: string;
  By: string;
  PublishedOn: string;
  UpdatedOn: string;
  OpensInNewTab: string;
}

declare module 'SharedStrings' {
  const strings: ISharedStrings;
  export = strings;
}
